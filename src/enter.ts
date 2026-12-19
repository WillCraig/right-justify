/**
 * True when inserted text is a single line break plus optional indentation,
 * which is the shape produced by pressing Enter (VS Code may auto-indent the
 * new line). Multi-line pastes and mid-text newlines return false.
 */
export function isEnterNewlineInsertion(text: string): boolean {
  return /^(?:\r\n|\r|\n)[ \t]*$/.test(text);
}
