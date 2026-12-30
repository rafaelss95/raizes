import { expect, test } from 'vitest';
import {
  gedcomLines,
  gedcomNode,
  gedcomPointer,
  gedcomRecord,
  gedcomText,
} from '#source/client/export/gedcom-lines';

const LONGEST_LINE_LENGTH = 255;
const REPEAT_COUNT = 120;
const START_PATTERN = /^\d (?:CONC|NOTE) /u;

function writtenLines(text: string): ReadonlyArray<string> {
  return gedcomLines([gedcomText('NOTE', text)])
    .trimEnd()
    .split('\r\n');
}

test('writes levels, identifiers, and pointers', () => {
  const record = gedcomRecord('INDI', 'I1', [
    gedcomNode('BIRT', '', [gedcomNode('DATE', '1901')]),
    gedcomPointer('FAMC', 'F1'),
  ]);
  expect(gedcomLines([record, gedcomNode('TRLR')])).toBe(
    '0 @I1@ INDI\r\n1 BIRT\r\n2 DATE 1901\r\n1 FAMC @F1@\r\n0 TRLR\r\n',
  );
});

test('doubles the at sign of a text', () => {
  expect(writtenLines('ana@example.test')).toStrictEqual(['0 NOTE ana@@example.test']);
});

test('keeps each line of a text, also an empty one', () => {
  expect(writtenLines('One\n\nTwo')).toStrictEqual(['0 NOTE One', '1 CONT', '1 CONT Two']);
});

test.each(['word and @ ', 'word', '🌳🌿 '])('splits a long text of %j without a loss', (part) => {
  const text = `Start\n${part.repeat(REPEAT_COUNT)}end`;
  const lines = writtenLines(text);
  const read = lines
    .map((line) =>
      line
        .replace(START_PATTERN, '')
        .replace(/^\d CONT /u, '\n')
        .replaceAll('@@', '@'),
    )
    .join('');
  expect(read).toBe(text);
  expect(Math.max(...lines.map((line) => line.length))).toBeLessThan(LONGEST_LINE_LENGTH);
  expect(lines.some((line) => /\s$/u.test(line))).toBe(false);
  expect(lines.some((line) => /CONC\s\s/u.test(line))).toBe(false);
  expect(lines.join('\n')).toMatch(/^1 CONC /mu);
});

test('shortens a value that cannot go on in another line', () => {
  const line = gedcomLines([gedcomNode('PAGE', 'a'.repeat(LONGEST_LINE_LENGTH))]).trimEnd();
  expect(line.length).toBeLessThan(LONGEST_LINE_LENGTH);
  expect(line.endsWith('…')).toBe(true);
});
