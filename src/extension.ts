import * as vscode from 'vscode';

import { isEnterNewlineInsertion } from './enter';
import { justifyLine, resolveColumn, type JustifyOperation, type Ruler } from './justify';

export const COMMANDS = {
  right: 'right-justify.rightJustify',
  center: 'right-justify.center',
  full: 'right-justify.fullJustify',
  remove: 'right-justify.removeJustification',
  /** Legacy ID from 0.0.1; kept working so existing keybindings keep working. */
  legacyRightDocument: 'right-justify.rj_document',
} as const;

function getTabSize(editor: vscode.TextEditor): number {
  const tabSize = editor.options.tabSize;
  if (typeof tabSize === 'number' && tabSize > 0) {
    return tabSize;
  }
  const configured = vscode.workspace.getConfiguration('editor', editor.document.uri).get<number>('tabSize', 4);
  return typeof configured === 'number' && configured > 0 ? configured : 4;
}

export function resolveEditorColumn(editor: vscode.TextEditor): number {
  const config = vscode.workspace.getConfiguration('rightJustify', editor.document.uri);
  const editorConfig = vscode.workspace.getConfiguration('editor', editor.document.uri);
  return resolveColumn({
    setting: config.get<number>('column', 0),
    rulers: editorConfig.get<readonly Ruler[]>('rulers', []),
    wordWrapColumn: editorConfig.get<number>('wordWrapColumn', 0) || undefined,
  });
}

function affectedLines(editor: vscode.TextEditor): number[] {
  const lines = new Set<number>();
  const selections =
    editor.selections.length > 0
      ? editor.selections
      : [new vscode.Selection(editor.selection.active, editor.selection.active)];
  for (const selection of selections) {
    const start = Math.min(selection.start.line, selection.end.line);
    const end = Math.max(selection.start.line, selection.end.line);
    for (let line = start; line <= end; line++) {
      if (line >= 0 && line < editor.document.lineCount) {
        lines.add(line);
      }
    }
  }
  return [...lines].sort((a, b) => a - b);
}

function applyOperation(
  editor: vscode.TextEditor,
  operation: JustifyOperation,
  lines?: readonly number[],
): Thenable<boolean> {
  const config = vscode.workspace.getConfiguration('rightJustify', editor.document.uri);
  const column = resolveEditorColumn(editor);
  const tabSize = getTabSize(editor);
  const skipOverlongLines = config.get<boolean>('skipOverlongLines', true);
  const targetLines = lines ?? affectedLines(editor);

  // A single editor.edit() call is a single undo step in VS Code.
  return editor.edit((builder) => {
    for (const lineNumber of targetLines) {
      if (lineNumber < 0 || lineNumber >= editor.document.lineCount) {
        continue;
      }
      const line = editor.document.lineAt(lineNumber);
      const replacement = justifyLine(line.text, operation, { column, tabSize, skipOverlongLines });
      if (replacement !== line.text) {
        builder.replace(new vscode.Range(lineNumber, 0, lineNumber, line.text.length), replacement);
      }
    }
  });
}

function isJustifyOnEnterLanguage(languageId: string): boolean {
  return languageId === 'plaintext' || languageId === 'markdown';
}

export function activate(context: vscode.ExtensionContext): void {
  let applyingJustifyOnEnter = false;

  const register = (id: string, operation: JustifyOperation): void => {
    context.subscriptions.push(
      vscode.commands.registerCommand(id, async () => {
        const editor = vscode.window.activeTextEditor;
        if (editor) {
          await applyOperation(editor, operation);
        }
      }),
    );
  };

  register(COMMANDS.right, 'right');
  register(COMMANDS.center, 'center');
  register(COMMANDS.full, 'full');
  register(COMMANDS.remove, 'remove');
  // Legacy alias: same handler as right-justify.rightJustify.
  register(COMMANDS.legacyRightDocument, 'right');

  // Justify-on-Enter: when the user presses Enter in plaintext/markdown,
  // right-justify the line they just finished. Off by default; one extra
  // edit, guarded against re-entrancy from its own change event.
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (applyingJustifyOnEnter) {
        return;
      }
      const enabled = vscode.workspace
        .getConfiguration('rightJustify', event.document.uri)
        .get<boolean>('justifyOnEnter', false);
      if (!enabled || !isJustifyOnEnterLanguage(event.document.languageId)) {
        return;
      }
      const lineNumbers = new Set<number>();
      for (const change of event.contentChanges) {
        if (change.rangeLength === 0 && isEnterNewlineInsertion(change.text)) {
          lineNumbers.add(change.range.start.line);
        }
      }
      if (lineNumbers.size === 0) {
        return;
      }
      const editor = vscode.window.visibleTextEditors.find((e) => e.document === event.document);
      if (!editor) {
        return;
      }
      applyingJustifyOnEnter = true;
      try {
        void applyOperation(editor, 'right', [...lineNumbers].sort((a, b) => a - b));
      } finally {
        // editor.edit is applied synchronously to the model queue; the
        // following change event (if any) is delivered afterwards, so
        // reset on the next tick.
        setImmediate(() => {
          applyingJustifyOnEnter = false;
        });
      }
    }),
  );
}

export function deactivate(): void {}
