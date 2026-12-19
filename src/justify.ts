export type JustifyOperation = 'right' | 'center' | 'full' | 'remove';

export interface JustifyOptions {
  /** Target visual column. Auto-resolved by the caller when omitted. */
  column?: number;
  /** Visual width of a tab stop, from the editor's tab size. */
  tabSize?: number;
  /** When true (default), lines longer than the column are left unchanged. */
  skipOverlongLines?: boolean;
}

export const DEFAULT_COLUMN = 80;
export const DEFAULT_TAB_SIZE = 4;

/** Visual width of `text` starting at visual column `startColumn`, expanding tabs to tab stops. */
export function visualLength(text: string, tabSize: number = DEFAULT_TAB_SIZE, startColumn = 0): number {
  const stop = tabSize > 0 ? tabSize : DEFAULT_TAB_SIZE;
  let column = startColumn;
  for (const ch of text) {
    if (ch === '\t') {
      column += stop - (column % stop);
    } else {
      column += 1;
    }
  }
  return column - startColumn;
}

/** An `editor.rulers` entry: either a numeric column or an object with a `column`. */
export type Ruler = number | { column?: number };

/**
 * Pick the justification column: an explicit setting (>0) wins, then the
 * first editor ruler, then `editor.wordWrapColumn`, else 80.
 */
export function resolveColumn(input: {
  setting?: number;
  rulers?: readonly Ruler[];
  wordWrapColumn?: number;
}): number {
  if (input.setting !== undefined && input.setting > 0) {
    return Math.floor(input.setting);
  }
  for (const ruler of input.rulers ?? []) {
    const column = typeof ruler === 'number' ? ruler : ruler?.column;
    if (typeof column === 'number' && Number.isFinite(column) && column > 0) {
      return Math.floor(column);
    }
  }
  if (input.wordWrapColumn !== undefined && input.wordWrapColumn > 0) {
    return Math.floor(input.wordWrapColumn);
  }
  return DEFAULT_COLUMN;
}

function normalize(line: string): string {
  return line.trim();
}

function rightJustifyLine(line: string, column: number, options: Required<Omit<JustifyOptions, 'column'>>): string {
  const content = normalize(line);
  if (content === '') {
    return '';
  }
  const width = visualLength(content, options.tabSize);
  if (width > column) {
    return options.skipOverlongLines ? line : content;
  }
  return ' '.repeat(column - width) + content;
}

function centerLine(line: string, column: number, options: Required<Omit<JustifyOptions, 'column'>>): string {
  const content = normalize(line);
  if (content === '') {
    return '';
  }
  const width = visualLength(content, options.tabSize);
  if (width > column) {
    return options.skipOverlongLines ? line : content;
  }
  const total = column - width;
  const left = Math.floor(total / 2);
  const right = total - left;
  return ' '.repeat(left) + content + ' '.repeat(right);
}

function fullJustifyLine(line: string, column: number, options: Required<Omit<JustifyOptions, 'column'>>): string {
  const content = normalize(line);
  if (content === '') {
    return '';
  }
  const words = content.split(/\s+/).filter((w) => w !== '');
  if (words.length <= 1) {
    return options.skipOverlongLines ? line : content;
  }
  const wordsWidth = words.reduce((sum, w) => sum + visualLength(w, options.tabSize), 0);
  if (wordsWidth + (words.length - 1) > column) {
    return options.skipOverlongLines ? line : words.join(' ');
  }
  const gaps = words.length - 1;
  const spaces = column - wordsWidth;
  const base = Math.floor(spaces / gaps);
  const extra = spaces % gaps;
  let result = words[0];
  for (let i = 1; i < words.length; i++) {
    result += ' '.repeat(base + (i - 1 < extra ? 1 : 0)) + words[i];
  }
  return result;
}

export function justifyLine(
  line: string,
  operation: JustifyOperation,
  options: JustifyOptions = {},
): string {
  const tabSize = options.tabSize !== undefined && options.tabSize > 0 ? options.tabSize : DEFAULT_TAB_SIZE;
  const skipOverlongLines = options.skipOverlongLines ?? true;
  const resolved: Required<Omit<JustifyOptions, 'column'>> = { tabSize, skipOverlongLines };

  switch (operation) {
    case 'remove':
      return normalize(line);
    case 'right':
    case 'center':
    case 'full': {
      const column = options.column !== undefined && options.column > 0 ? Math.floor(options.column) : undefined;
      if (column === undefined) {
        // No target column: infer the widest trimmed line is not known for a
        // single line, so fall back to the default column via callers that
        // pass a column. For a bare line, left-pad to the default column.
        return justifyLine(line, operation, { ...options, column: DEFAULT_COLUMN });
      }
      if (operation === 'right') {
        return rightJustifyLine(line, column, resolved);
      } else if (operation === 'center') {
        return centerLine(line, column, resolved);
      } else {
        return fullJustifyLine(line, column, resolved);
      }
    }
    default: {
      const exhaustive: never = operation;
      throw new Error(`Unknown justify operation: ${String(exhaustive)}`);
    }
  }
}

/** Justify every line in `text`, preserving the input's line-ending style detection for joins with `\n`. */
export function justifyText(text: string, operation: JustifyOperation, options: JustifyOptions = {}): string {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r\n|\n|\r/);
  let column = options.column;
  if (operation !== 'remove' && (column === undefined || column <= 0)) {
    const tabSize = options.tabSize !== undefined && options.tabSize > 0 ? options.tabSize : DEFAULT_TAB_SIZE;
    column = lines.reduce((max, line) => {
      const content = normalize(line);
      return content === '' ? max : Math.max(max, visualLength(content, tabSize));
    }, 0);
    if (column <= 0) {
      column = DEFAULT_COLUMN;
    }
  }
  return lines.map((line) => justifyLine(line, operation, { ...options, column })).join(eol);
}

export function rightJustify(text: string, options: JustifyOptions = {}): string {
  return justifyText(text, 'right', options);
}

export function centerJustify(text: string, options: JustifyOptions = {}): string {
  return justifyText(text, 'center', options);
}

export function fullJustify(text: string, options: JustifyOptions = {}): string {
  return justifyText(text, 'full', options);
}

export function removeJustification(text: string): string {
  return justifyText(text, 'remove');
}
