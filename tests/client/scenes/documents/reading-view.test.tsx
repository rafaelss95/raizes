import { fireEvent, screen, within } from '@testing-library/react';
import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { beforeEach, expect, test, vi } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import { registerPageActions } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { TextPart } from '#source/client/family/document-text';
import { ReadingMark } from '#source/client/scenes/documents/reading-view';
import { documentTexts, sheetPlaceText, textTabName } from '#source/client/texts/documents-texts';
import { glossaryTexts } from '#source/client/texts/glossary-texts';
import {
  linesWith,
  openReader,
  passTime,
  pressKey,
  pressPart,
  reader,
  scrollTo,
  showReaderPage,
} from '#tests/client/scenes/fakes/reader-page';
import { sampleDocument } from '#tests/support/scene-family';

const ARRIVAL_TIME = 2500;
const SELECTION_TIME = 400;
const openGlossary = vi.fn<(id?: string) => void>();
const linkedDocument: FamilyDocument = {
  ...sampleDocument,
  modernText: 'Gil was here. Nobody else.',
  summaryLinks: [{ firstLine: 0, lastLine: 0, passage: 1, text: 'Gil was here.' }],
  todayText: {
    isPartial: true,
    sentences: [
      { places: [{ firstLine: 0, lastLine: 1, passage: 0 }], text: 'First and second.' },
      { places: [{ firstLine: 0, lastLine: 0, passage: 1 }], text: 'Vicar Sample.' },
    ],
    terms: [{ meaning: 'a priest', term: 'Vigario' }],
  },
};

function countOf(name: string): number {
  return reader.calls.filter((call) => call.name === name).length;
}

async function pressLine(index: number): Promise<void> {
  const line = reader.lines[index];
  expect.assert(line != null);
  fireEvent.click(line);
  await passTime(ARRIVAL_TIME);
}

async function select(first: number, last: number): Promise<void> {
  const [start, end] = [reader.lines[first], reader.lines[last]];
  expect.assert(start != null);
  expect.assert(end != null);
  document.getSelection()?.setBaseAndExtent(start, 0, end, end.childNodes.length);
  fireEvent(document, new Event('selectionchange'));
  await passTime(SELECTION_TIME);
}

beforeEach(() => {
  vi.clearAllMocks();
  document.getSelection()?.removeAllRanges();
  setViewer(null);
  registerPageActions({ openGlossary });
});

test.each([{ isMotionReduced: false }, { isMotionReduced: true }])(
  'circles the chosen line on the page and keeps the text in place',
  async (look) => {
    showReaderPage(look);
    await openReader(sampleDocument);
    await passTime(1000);
    scrollTo.mockClear();
    await pressLine(1);
    expect(reader.isFinished).toBe(true);
    expect(linesWith('marked')).toStrictEqual([1]);
    expect(countOf('setLineDash')).toBeGreaterThan(0);
    expect(scrollTo).not.toHaveBeenCalled();
    pressPart('go-on');
    await passTime(100);
    expect(linesWith('marked')).toHaveLength(0);
  },
);

test('turns to the sheet of the sentence that was chosen in the summary', async () => {
  showReaderPage();
  await openReader(linkedDocument);
  fireEvent.click(screen.getByText('Nobody else.'));
  await passTime(100);
  expect(reader.isFinished).toBe(false);
  fireEvent.click(screen.getByText('Gil was here.'));
  await passTime(ARRIVAL_TIME);
  expect(reader.sheetPlace).toBe(sheetPlaceText(2, 2));
});

test('shows every line of a selection, and a tap on it changes nothing', async () => {
  showReaderPage();
  await openReader(sampleDocument);
  await select(0, 1);
  expect(linesWith('marked')).toStrictEqual([0, 1]);
  await pressLine(1);
  expect(linesWith('marked')).toHaveLength(2);
  document.getSelection()?.removeAllRanges();
  fireEvent(document, new Event('selectionchange'));
  await passTime(SELECTION_TIME);
  expect(linesWith('marked')).toHaveLength(2);
});

test('offers the text of the time and the text of today', async () => {
  showReaderPage();
  await openReader(linkedDocument);
  const tabs = screen.getByRole('group', { name: documentTexts.textVersions });
  expect(screen.getByText(documentTexts.partialText)).toBeVisible();
  expect(screen.queryByTestId('document-today')).not.toBeInTheDocument();
  fireEvent.click(within(tabs).getByText(textTabName(TextPart.TODAY)));
  await passTime(1000);
  expect(reader.isFinished).toBe(true);
  expect(within(tabs).getByText(textTabName(TextPart.TODAY))).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(within(tabs).getByText(textTabName(TextPart.TRANSCRIPTION))).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  expect(reader.lines).toHaveLength(0);
  expect(screen.getByTestId('document-today')).toHaveTextContent(
    `First and second. Vicar Sample.${documentTexts.oldWords}Vigarioa priest`,
  );
  fireEvent.click(screen.getByText('Vicar Sample.'));
  await passTime(ARRIVAL_TIME);
  expect(reader.sheetPlace).toBe(sheetPlaceText(2, 2));
});

test('has one text without a marked passage', async () => {
  showReaderPage();
  await openReader({ ...sampleDocument, passages: [] });
  expect(screen.queryByRole('group', { name: documentTexts.textVersions })).toBeNull();
  expect(screen.queryByTestId('place-hint')).not.toBeInTheDocument();
  expect(screen.queryByText(documentTexts.transcription)).not.toBeInTheDocument();
});

test('starts at the passage of the person whose sheet opened the document', async () => {
  const [first, second] = sampleDocument.passages;
  expect.assert(first != null);
  expect.assert(second != null);
  const lines = second.lines.map((line) => ({ ...line, text: 'Second [Rosa|grandmother]' }));
  showReaderPage();
  await openReader(
    { ...sampleDocument, passages: [first, { ...second, lines, sheet: 0 }] },
    { personId: 'grandmother' },
  );
  const read = new Set<number>();
  for (let step = 0; step < 30; step += 1) {
    await passTime(200);
    for (const line of linesWith('line-reading')) {
      read.add(line);
    }
  }
  expect(read).toContain(2);
  expect(read).not.toContain(0);
});

test('writes the old text with its people', async () => {
  showReaderPage();
  await openReader(sampleDocument);
  const text = screen.getByTestId('document-transcription');
  expect(text).toHaveTextContent('First Gil & lineSecond line Vigario Sample');
  expect(within(text).getByRole('link', { name: 'Gil' })).toHaveAttribute(
    'href',
    expect.stringContaining('person=grandfather'),
  );
});

test('explains an old word without choosing its sentence and closes only the note', async () => {
  showReaderPage();
  await openReader({ ...linkedDocument, modernText: 'Casou na freguesia.' });
  fireEvent.click(screen.getByText('freguesia'));
  await passTime(100);
  const note = screen.getByRole('dialog', { name: 'Freguesia' });
  expect(reader.isFinished).toBe(false);
  await pressKey('Escape');
  expect(note).not.toBeInTheDocument();
  expect(reader.layer).toBeVisible();
  fireEvent.click(screen.getByText('freguesia'));
  await passTime(100);
  fireEvent.click(screen.getByText(glossaryTexts.openGlossary));
  expect(openGlossary).toHaveBeenCalledOnce();
});

test.each(Object.values(ReadingMark))(
  'leaves the mark "%s" of a line to the styles of the reader',
  (mark) => {
    const styleFiles = globSync('source/client/**/*.css').filter(
      (file) => basename(file) !== 'document-reader.css',
    );
    const ownRule = new RegExp(String.raw`(?:^|[\s,>+~])\.${mark}(?![\w-])`, 'mu');
    const others = styleFiles.filter((file) => ownRule.test(readFileSync(file, 'utf8')));
    expect(styleFiles).not.toHaveLength(0);
    expect(others).toStrictEqual([]);
  },
);
