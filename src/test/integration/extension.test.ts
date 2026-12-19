import * as assert from 'assert';

import * as vscode from 'vscode';

const COLUMN = 10;

async function openEditor(content: string, languageId = 'plaintext'): Promise<vscode.TextEditor> {
  const doc = await vscode.workspace.openTextDocument({ content, language: languageId });
  return vscode.window.showTextDocument(doc);
}

async function setColumn(value: number): Promise<void> {
  await vscode.workspace
    .getConfiguration('rightJustify')
    .update('column', value, vscode.ConfigurationTarget.Global);
}

async function delay(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

suite('Right Justify integration', () => {
  setup(async () => {
    await setColumn(COLUMN);
  });

  teardown(async () => {
    await vscode.workspace
      .getConfiguration('rightJustify')
      .update('column', undefined, vscode.ConfigurationTarget.Global);
    await vscode.workspace
      .getConfiguration('rightJustify')
      .update('justifyOnEnter', undefined, vscode.ConfigurationTarget.Global);
    await vscode.commands.executeCommand('workbench.action.closeAllEditors');
  });

  test('extension is present with the legacy command id', async () => {
    const ext = vscode.extensions.getExtension('willcraig.right-justify');
    assert.ok(ext, 'extension willcraig.right-justify should be installed');
    const commands = await vscode.commands.getCommands(true);
    for (const id of [
      'right-justify.rightJustify',
      'right-justify.center',
      'right-justify.fullJustify',
      'right-justify.removeJustification',
      'right-justify.rj_document',
    ]) {
      assert.ok(commands.includes(id), `command ${id} should be registered`);
    }
  });

  test('right justify applies to the cursor line', async () => {
    const editor = await openEditor('hello\nworld');
    editor.selection = new vscode.Selection(new vscode.Position(0, 0), new vscode.Position(0, 0));
    await vscode.commands.executeCommand('right-justify.rightJustify');
    assert.strictEqual(editor.document.getText(), '     hello\nworld');
  });

  test('right justify applies to a multi-line selection', async () => {
    const editor = await openEditor('hi\nthere\nother');
    editor.selection = new vscode.Selection(new vscode.Position(0, 0), new vscode.Position(1, 5));
    await vscode.commands.executeCommand('right-justify.rightJustify');
    assert.strictEqual(editor.document.getText(), '        hi\n     there\nother');
  });

  test('multiple cursors justify every cursor line in one command', async () => {
    const editor = await openEditor('a\nbb\nccc');
    editor.selections = [
      new vscode.Selection(new vscode.Position(0, 0), new vscode.Position(0, 0)),
      new vscode.Selection(new vscode.Position(2, 0), new vscode.Position(2, 0)),
    ];
    await vscode.commands.executeCommand('right-justify.rightJustify');
    assert.strictEqual(editor.document.getText(), '         a\nbb\n       ccc');
  });

  test('legacy command id right-justifies like the new one', async () => {
    const editor = await openEditor('hello');
    await vscode.commands.executeCommand('right-justify.rj_document');
    assert.strictEqual(editor.document.getText(), '     hello');
  });

  test('center command centers the line', async () => {
    const editor = await openEditor('ab');
    await vscode.commands.executeCommand('right-justify.center');
    assert.strictEqual(editor.document.getText(), '    ab    ');
  });

  test('full justify spreads words across the line', async () => {
    const editor = await openEditor('a b c');
    await vscode.commands.executeCommand('right-justify.fullJustify');
    assert.strictEqual(editor.document.getText(), 'a    b   c');
  });

  test('remove justification strips padding', async () => {
    const editor = await openEditor('     hello   ');
    await vscode.commands.executeCommand('right-justify.removeJustification');
    assert.strictEqual(editor.document.getText(), 'hello');
  });

  test('empty lines stay empty', async () => {
    const editor = await openEditor('a\n\nb');
    editor.selection = new vscode.Selection(new vscode.Position(0, 0), new vscode.Position(2, 1));
    await vscode.commands.executeCommand('right-justify.rightJustify');
    assert.strictEqual(editor.document.getText(), '         a\n\n         b');
  });

  test('over-long lines are left alone by default', async () => {
    const editor = await openEditor('this line is way too long');
    await vscode.commands.executeCommand('right-justify.rightJustify');
    assert.strictEqual(editor.document.getText(), 'this line is way too long');
  });

  test('tabs are handled by visual column using the editor tab size', async () => {
    const editor = await openEditor('a\tb');
    editor.options.tabSize = 4;
    await vscode.commands.executeCommand('right-justify.rightJustify');
    // Visual width of "a\tb" at tabSize 4 is 5, so 5 spaces of padding to column 10.
    assert.strictEqual(editor.document.getText(), '     a\tb');
  });

  test('a command is a single undo step', async () => {
    const editor = await openEditor('a\nbb\nccc');
    editor.selection = new vscode.Selection(new vscode.Position(0, 0), new vscode.Position(2, 3));
    await vscode.commands.executeCommand('right-justify.rightJustify');
    assert.strictEqual(editor.document.getText(), '         a\n        bb\n       ccc');
    await vscode.commands.executeCommand('undo');
    assert.strictEqual(editor.document.getText(), 'a\nbb\nccc');
  });

  test('justify-on-Enter right-justifies the finished line in plaintext', async () => {
    await vscode.workspace
      .getConfiguration('rightJustify')
      .update('justifyOnEnter', true, vscode.ConfigurationTarget.Global);
    const editor = await openEditor('hello', 'plaintext');
    editor.selection = new vscode.Selection(new vscode.Position(0, 5), new vscode.Position(0, 5));
    await editor.edit((builder) => {
      builder.insert(new vscode.Position(0, 5), '\n');
    });
    // The change listener applies the edit asynchronously; poll briefly.
    let text = editor.document.getText();
    for (let i = 0; i < 50 && !text.startsWith('     hello'); i++) {
      await delay(100);
      text = editor.document.getText();
    }
    assert.ok(
      text.startsWith('     hello'),
      `expected first line right-justified, got ${JSON.stringify(text)}`,
    );
  });

  test('justify-on-Enter ignores a pasted multi-line insert starting with a newline', async () => {
    await vscode.workspace
      .getConfiguration('rightJustify')
      .update('justifyOnEnter', true, vscode.ConfigurationTarget.Global);
    const editor = await openEditor('hello', 'plaintext');
    editor.selection = new vscode.Selection(new vscode.Position(0, 5), new vscode.Position(0, 5));
    await editor.edit((builder) => {
      builder.insert(new vscode.Position(0, 5), '\nsecond line');
    });
    await delay(300);
    assert.strictEqual(editor.document.getText(), 'hello\nsecond line');
  });

  test('justify-on-Enter does nothing by default', async () => {
    const editor = await openEditor('hello', 'plaintext');
    editor.selection = new vscode.Selection(new vscode.Position(0, 5), new vscode.Position(0, 5));
    await editor.edit((builder) => {
      builder.insert(new vscode.Position(0, 5), '\n');
    });
    await delay(300);
    assert.strictEqual(editor.document.getText(), 'hello\n');
  });
});
