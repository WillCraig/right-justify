import * as assert from 'assert';

import {
  centerJustify,
  fullJustify,
  justifyLine,
  justifyText,
  removeJustification,
  resolveColumn,
  rightJustify,
  visualLength,
} from '../../justify';
import { rightJustify as legacyRightJustify } from '../../rj';

suite('justifyLine right', () => {
  test('pads on the left to the column', () => {
    assert.strictEqual(justifyLine('hello', 'right', { column: 10 }), '     hello');
  });

  test('trims existing leading and trailing whitespace', () => {
    assert.strictEqual(justifyLine('  hello  ', 'right', { column: 10 }), '     hello');
  });

  test('empty and whitespace-only lines stay empty', () => {
    assert.strictEqual(justifyLine('', 'right', { column: 10 }), '');
    assert.strictEqual(justifyLine('   ', 'right', { column: 10 }), '');
    assert.strictEqual(justifyLine('\t', 'right', { column: 10 }), '');
  });

  test('over-long lines are left alone by default', () => {
    assert.strictEqual(justifyLine('12345678901', 'right', { column: 10 }), '12345678901');
    assert.strictEqual(justifyLine('  12345678901', 'right', { column: 10 }), '  12345678901');
  });

  test('over-long lines are trimmed when skipping is off', () => {
    assert.strictEqual(
      justifyLine('  12345678901  ', 'right', { column: 10, skipOverlongLines: false }),
      '12345678901',
    );
  });

  test('tabs count by visual column using the tab size', () => {
    // '\t' at column 8 moves to column 8; "ab" occupies 8..10, width 10.
    assert.strictEqual(visualLength('\tab', 8), 10);
    assert.strictEqual(visualLength('a\tb', 4), 5);
    // Content "a\tb" visual width 5 with tabSize 4, padded to column 10.
    assert.strictEqual(justifyLine('a\tb', 'right', { column: 10, tabSize: 4 }), '     a\tb');
    // Leading tabs are trimmed as leading whitespace.
    assert.strictEqual(justifyLine('\tabcdef', 'right', { column: 10, tabSize: 8 }), '    abcdef');
    // A line whose raw length fits but visual length does not is over-long.
    assert.strictEqual(justifyLine('a\tbcdefg', 'right', { column: 10, tabSize: 8 }), 'a\tbcdefg');
  });

  test('exact-fit line gets no padding', () => {
    assert.strictEqual(justifyLine('1234567890', 'right', { column: 10 }), '1234567890');
  });
});

suite('justifyLine center', () => {
  test('centers with the extra space on the right', () => {
    assert.strictEqual(justifyLine('ab', 'center', { column: 10 }), '    ab    ');
    assert.strictEqual(justifyLine('abc', 'center', { column: 10 }), '   abc    ');
  });

  test('empty lines stay empty and over-long lines are left alone', () => {
    assert.strictEqual(justifyLine('', 'center', { column: 10 }), '');
    assert.strictEqual(justifyLine('12345678901', 'center', { column: 10 }), '12345678901');
  });
});

suite('justifyLine full', () => {
  test('spreads words across the line', () => {
    assert.strictEqual(justifyLine('a b c', 'full', { column: 10 }), 'a    b   c');
    assert.strictEqual(justifyLine('one two', 'full', { column: 10 }), 'one    two');
  });

  test('result fills the column exactly', () => {
    const line = justifyLine('aa bb cc dd', 'full', { column: 20 });
    assert.strictEqual(visualLength(line, 4), 20);
  });

  test('single word cannot spread and is left alone by default', () => {
    assert.strictEqual(justifyLine('hello', 'full', { column: 10 }), 'hello');
  });

  test('empty lines stay empty; over-long lines are left alone', () => {
    assert.strictEqual(justifyLine('', 'full', { column: 10 }), '');
    assert.strictEqual(justifyLine('aaaa bbbb cccc', 'full', { column: 10 }), 'aaaa bbbb cccc');
  });

  test('tabs between words collapse into spread spaces', () => {
    assert.strictEqual(justifyLine('a\tb', 'full', { column: 6, tabSize: 4 }), 'a    b');
  });
});

suite('justifyLine remove', () => {
  test('strips leading and trailing whitespace', () => {
    assert.strictEqual(justifyLine('     hello   ', 'remove'), 'hello');
    assert.strictEqual(justifyLine('\t hello\t', 'remove'), 'hello');
  });

  test('empty lines stay empty', () => {
    assert.strictEqual(justifyLine('   ', 'remove'), '');
  });
});

suite('resolveColumn', () => {
  test('explicit setting wins', () => {
    assert.strictEqual(resolveColumn({ setting: 40, rulers: [{ column: 100 }], wordWrapColumn: 60 }), 40);
  });

  test('first ruler wins over wordWrapColumn', () => {
    assert.strictEqual(resolveColumn({ setting: 0, rulers: [{ column: 100 }], wordWrapColumn: 60 }), 100);
    assert.strictEqual(resolveColumn({ rulers: [{}, { column: 72 }], wordWrapColumn: 60 }), 72);
  });

  test('numeric ruler resolves and is floored', () => {
    assert.strictEqual(resolveColumn({ setting: 0, rulers: [100] }), 100);
    assert.strictEqual(resolveColumn({ rulers: [100.9] }), 100);
  });

  test('mixed numeric and object rulers keep first-valid order', () => {
    assert.strictEqual(resolveColumn({ rulers: [{ column: 90 }, 100] }), 90);
    assert.strictEqual(resolveColumn({ rulers: [0, 100, { column: 72 }] }), 100);
    assert.strictEqual(resolveColumn({ rulers: [{}, 0, { column: 72 }, 100] }), 72);
  });

  test('numeric ruler beats wordWrapColumn', () => {
    assert.strictEqual(resolveColumn({ setting: 0, rulers: [100], wordWrapColumn: 60 }), 100);
  });

  test('wordWrapColumn wins over the default', () => {
    assert.strictEqual(resolveColumn({ setting: 0, rulers: [], wordWrapColumn: 60 }), 60);
  });

  test('falls back to 80', () => {
    assert.strictEqual(resolveColumn({}), 80);
    assert.strictEqual(resolveColumn({ setting: 0, rulers: [{ column: 0 }], wordWrapColumn: 0 }), 80);
  });

  test('invalid numeric and object rulers are skipped before falling back to 80', () => {
    assert.strictEqual(
      resolveColumn({ setting: 0, rulers: [0, -10, Number.NaN, Infinity, {}, { column: 0 }, { column: -3 }] }),
      80,
    );
  });
});

suite('justifyText / legacy rightJustify', () => {
  test('right-justifies every line to an explicit column', () => {
    assert.strictEqual(rightJustify('hi\nthere', { column: 8 }), '      hi\n   there');
  });

  test('without a column, aligns to the widest trimmed line (legacy behaviour)', () => {
    assert.strictEqual(rightJustify('hi\nthere'), '   hi\nthere');
    assert.strictEqual(legacyRightJustify('hi\nthere'), '   hi\nthere');
  });

  test('preserves CRLF line endings', () => {
    assert.strictEqual(rightJustify('hi\r\nthere', { column: 6 }), '    hi\r\n there');
  });

  test('empty lines in the middle stay empty', () => {
    assert.strictEqual(rightJustify('a\n\nb', { column: 4 }), '   a\n\n   b');
  });

  test('center and full and remove over text', () => {
    assert.strictEqual(centerJustify('ab', { column: 6 }), '  ab  ');
    assert.strictEqual(fullJustify('a b', { column: 6 }), 'a    b');
    assert.strictEqual(removeJustification('  hi  \n bye '), 'hi\nbye');
  });

  test('justifyText with an operation', () => {
    assert.strictEqual(justifyText('x\nyy', 'right', { column: 3 }), '  x\n yy');
  });
});
