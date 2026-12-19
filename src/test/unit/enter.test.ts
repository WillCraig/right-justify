import * as assert from 'assert';

import { isEnterNewlineInsertion } from '../../enter';

suite('isEnterNewlineInsertion', () => {
  test('accepts a single line break with optional indentation', () => {
    assert.strictEqual(isEnterNewlineInsertion('\n'), true);
    assert.strictEqual(isEnterNewlineInsertion('\r\n'), true);
    assert.strictEqual(isEnterNewlineInsertion('\r'), true);
    assert.strictEqual(isEnterNewlineInsertion('\n  '), true);
    assert.strictEqual(isEnterNewlineInsertion('\n\t'), true);
    assert.strictEqual(isEnterNewlineInsertion('\r\n    \t'), true);
  });

  test('rejects multi-line pastes and additional content', () => {
    assert.strictEqual(isEnterNewlineInsertion('\nsecond line'), false);
    assert.strictEqual(isEnterNewlineInsertion('\nfoo'), false);
    assert.strictEqual(isEnterNewlineInsertion('a\nb'), false);
    assert.strictEqual(isEnterNewlineInsertion('\n  foo'), false);
    assert.strictEqual(isEnterNewlineInsertion('\n\n'), false);
    assert.strictEqual(isEnterNewlineInsertion('\r\nfoo'), false);
  });

  test('rejects mid-text inserts, non-newline text, and empty text', () => {
    assert.strictEqual(isEnterNewlineInsertion('hello\n'), false);
    assert.strictEqual(isEnterNewlineInsertion(' \n'), false);
    assert.strictEqual(isEnterNewlineInsertion(''), false);
    assert.strictEqual(isEnterNewlineInsertion(' '), false);
    assert.strictEqual(isEnterNewlineInsertion('hello'), false);
    assert.strictEqual(isEnterNewlineInsertion('\t'), false);
  });
});
