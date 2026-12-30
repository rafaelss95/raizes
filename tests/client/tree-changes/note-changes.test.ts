import { expect, test } from 'vitest';
import { noteChanges, notesWith } from '#source/client/tree-changes/note-changes';

const OLD_JOB = 'He was a baker in the north';
const OLD_BOAT = 'He had a boat';
const oldNotes = [OLD_JOB, OLD_BOAT, 'Nobody knows his school'];
const writtenNotes = [
  'A new note',
  'He had a red boat',
  'He was a baker and a painter in the north',
  'Another new note',
];

test('tells an edited note from a new one, in any order', () => {
  expect(noteChanges(oldNotes, writtenNotes)).toStrictEqual({
    added: ['A new note', 'Another new note'],
    edited: [
      { after: 'He was a baker and a painter in the north', before: OLD_JOB },
      { after: 'He had a red boat', before: OLD_BOAT },
    ],
    removed: ['Nobody knows his school'],
  });
});

test('takes one note in the place of another as a rewrite', () => {
  expect(noteChanges([OLD_JOB, OLD_BOAT], [OLD_JOB, 'Sailor'])).toStrictEqual({
    added: [],
    edited: [{ after: 'Sailor', before: OLD_BOAT }],
    removed: [],
  });
});

test('keeps every text written over two equal notes', () => {
  const equalNotes = [OLD_BOAT, OLD_BOAT];
  const texts = ['He had a red boat', 'He had a blue boat'];
  expect(notesWith(equalNotes, noteChanges(equalNotes, texts))).toStrictEqual(texts);
  expect(notesWith(equalNotes, noteChanges(equalNotes, ['Sailor']))).toStrictEqual(['Sailor']);
});

test('writes the changes in the notes, each one once', () => {
  const changes = noteChanges(oldNotes, writtenNotes);
  const newNotes = [
    'He was a baker and a painter in the north',
    'He had a red boat',
    'A new note',
    'Another new note',
  ];
  expect(notesWith(oldNotes, changes)).toStrictEqual(newNotes);
  expect(notesWith(newNotes, changes)).toStrictEqual(newNotes);
});

test('lets a note that the family file corrected win over an older edit', () => {
  const corrected = ['He was a baker in the south', OLD_BOAT];
  expect(notesWith(corrected, noteChanges(oldNotes, writtenNotes))).toStrictEqual([
    'He was a baker in the south',
    'He had a red boat',
    'A new note',
    'Another new note',
  ]);
});
