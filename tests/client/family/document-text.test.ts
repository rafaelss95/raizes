import { expect, test } from 'vitest';
import {
  documentText,
  hasSameLines,
  TextPart,
  textPartOrNull,
  withDocumentText,
} from '#source/client/family/document-text';
import { sampleDocument } from '#tests/support/scene-family';

const TRANSCRIPTION = 'First Gil & line\nSecond line\nVigario Sample';

function linesAfter(text: string): ReadonlyArray<string> {
  const { passages } = withDocumentText(sampleDocument, TextPart.TRANSCRIPTION, text);
  return passages.flatMap(({ lines }) => lines.map((line) => line.text));
}

test('writes each text as the family reads it', () => {
  expect(documentText(sampleDocument, TextPart.SUMMARY)).toBe('Sample text');
  expect(documentText(sampleDocument, TextPart.TRANSCRIPTION)).toBe(TRANSCRIPTION);
});

test('changes only the summary', () => {
  expect(withDocumentText(sampleDocument, TextPart.SUMMARY, 'Another text')).toStrictEqual({
    ...sampleDocument,
    modernText: 'Another text',
  });
});

test('keeps the link of a person and the place of each line', () => {
  expect(linesAfter('First Gill & line\nSecond lane\nVigario Sample')).toStrictEqual([
    'First [Gill|grandfather] & line~',
    'Second lane',
    'Vigario Sample',
  ]);
  expect(linesAfter('The first Gil and line\nSecond line\nVigario Sample')).toStrictEqual([
    'The first [Gil|grandfather] and line~',
    'Second line',
    'Vigario Sample',
  ]);
});

test.each([
  { text: 'Gilda and [Gil|grandfather]', written: 'Gilda with Gil' },
  { text: 'Gil and [Gil|grandfather]', written: 'Gil with Gil' },
])('links the name in its own place in $text', ({ text, written }) => {
  const [passage] = sampleDocument.passages;
  expect.assert(passage != null);
  const lines = passage.lines
    .slice(0, 1)
    .map((line) => Object.assign(structuredClone(line), { text }));
  const shown = { ...sampleDocument, passages: [{ ...passage, lines }] };
  const { passages } = withDocumentText(shown, TextPart.TRANSCRIPTION, written);
  expect(passages.flatMap((changed) => changed.lines.map((line) => line.text))).toStrictEqual([
    text.replace('and', 'with'),
  ]);
});

test('keeps the empty lines around the text', () => {
  const todayText = { sentences: ['', 'One.', ''].map((text) => ({ places: [], text })) };
  const changed = withDocumentText({ ...sampleDocument, todayText }, TextPart.TODAY, 'Two.');
  expect(changed.todayText?.sentences.map(({ text }) => text)).toStrictEqual(['', 'Two.', '']);
});

test('drops the link when the name leaves the line', () => {
  expect(linesAfter('Nobody\nSecond line\nVigario Sample')).toStrictEqual([
    'Nobody~',
    'Second line',
    'Vigario Sample',
  ]);
});

test('refuses a transcription with another number of lines', () => {
  expect(hasSameLines(TRANSCRIPTION, 'One line')).toBe(false);
  expect(withDocumentText(sampleDocument, TextPart.TRANSCRIPTION, 'One line')).toBe(sampleDocument);
});

test('knows the names of the texts', () => {
  expect(textPartOrNull('summary')).toBe(TextPart.SUMMARY);
  expect(textPartOrNull('other')).toBeNull();
});
