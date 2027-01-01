import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { ancestorLines, ROOT_NUMBER } from '#source/client/family/ancestor-numbers';
import { Filiation } from '#source/client/family/document-record';
import { personOf } from '#source/client/family/family-store';
import { Proof, Sex } from '#source/client/family/family-types';
import { createdBook } from '#source/client/scenes/book/book-pages';
import { lifeEvents, personFacts } from '#source/client/scenes/book/book-people';
import { BookPart } from '#source/client/scenes/book/book-types';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import {
  bookNumberText,
  bookRepeatedText,
  bookTexts,
  documentPhrase,
  readyText,
  treeTitle,
} from '#source/client/texts/book-texts';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { MissingCanvasError } from '#source/errors/missing-canvas-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { choiceOf } from '#tests/client/scenes/fakes/book-choice';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { familyWithPerson, sampleDocument, sceneFamily } from '#tests/support/scene-family';
import { familyOfCousins } from '#tests/support/shared-ancestors';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

const GRANDFATHER_NUMBER = 4;
const every = new Set(Object.values(BookPart));
const changes = new Map<string, Partial<Person>>([
  ['aunt', { birth: '05/06/1980, Porto', searchNames: ['Nina Lago', 'Lulu'] }],
  ['child', { birth: '02/03/2001, Porto' }],
  [
    'grandfather',
    {
      baptism: '1930, Old church',
      birth: '01/02/1930, Ilha',
      birthProof: Proof.INDEXED,
      death: '03/04/1999, Vale',
      details: [{ label: 'Work', text: 'Carpenter' }],
      marriage: '05/05/1950, Vale',
      notes: ['He built the pier → alone.', 'Helena keeps his watch.', 'Fabio saw it.'],
      proof: Proof.CERTIFICATE,
    },
  ],
  [
    'grandmother',
    { isDeceased: true, proof: Proof.BOOK, shortBirth: 'n. 1932', shortDeath: '2001' },
  ],
]);
const showProgress = vi.fn<(share: number, text: string) => Promise<void>>(() => Promise.resolve());

function bookFamily(more: Partial<Family> = {}): Family {
  const people = sceneFamily.people.map((person) => ({ ...person, ...changes.get(person.id) }));
  return { ...sceneFamily, people, ...more };
}

async function writtenPages(
  parts: ReadonlySet<BookPart> = every,
  family = bookFamily(),
): Promise<ReadonlyArray<string>> {
  openWholePage({ family });
  setViewer(null);
  FakeCanvas.picture = tinyJpeg();
  vi.stubGlobal('Image', FakeImage);
  vi.stubGlobal('setTimeout', queueMicrotask);
  const { bytes } = await createdBook(choiceOf(parts), showProgress, viewState.rootId);
  return pageTexts(bytes);
}

function loseTheCanvasOnDocuments(_share: number, text: string): Promise<void> {
  FakeCanvas.picture = text === documentPhrase(0) ? null : tinyJpeg();
  return Promise.resolve();
}

beforeEach(() => {
  showProgress.mockClear();
});

test('writes the cover, the tree, the people, the documents, and the index', async () => {
  const pages = await writtenPages();
  const [cover, introduction, tree, generations] = pages;
  expect(cover).toBe('');
  expect(introduction).toContain(bookTexts.howToRead);
  expect(introduction).toContain(bookTexts.documents);
  expect(tree).toContain(treeTitle('Ana Clara'));
  expect(generations).toContain(bookTexts.generationsTitle);
  expect(pages.at(-1)).toContain(bookTexts.index);
  const shares = showProgress.mock.calls.map(([share]) => share);
  expect(shares).toStrictEqual(shares.toSorted((one, other) => one - other));
  expect(showProgress.mock.calls.map(([, text]) => text)).toStrictEqual([
    bookTexts.preparingCover,
    bookTexts.preparingTree,
    bookTexts.preparingStories,
    bookTexts.preparingPeople,
    documentPhrase(0),
    bookTexts.preparingIndex,
    bookTexts.numberingPages,
    bookTexts.sewing,
  ]);
});

test('tells the life of a person', async () => {
  const pages = await writtenPages(new Set([BookPart.PEOPLE]));
  const text = pages.slice(2).join('\n');
  expect(text).toContain('Gil Lago Filho');
  expect(text).toContain('Carpenter');
  expect(text).toContain('Old church');
  expect(text).toContain('69 anos');
  expect(text).toContain('He built the pier ? alone.');
  expect(text).toContain(bookTexts.dies);
});

test('shows the proof of each fact', async () => {
  changes.set('grandmother', {
    baptism: '1932, Old church',
    baptismProof: Proof.ORIGINAL,
    isDeceased: true,
    marriage: '05/05/1950, Vale',
    marriageProof: Proof.INDEXED,
    proof: Proof.BOOK,
  });
  await writtenPages();
  const facts = personFacts(personOf('grandmother'));
  const proofs = new Map(facts.map(({ label, proof }) => [label, proof]));
  expect(proofs.get(bookTexts.baptism)).toBe(Proof.ORIGINAL);
  expect(proofs.get(bookTexts.marriage)).toBe(Proof.INDEXED);
});

test('writes the dates, the sheet, and the notes of who is alive', async () => {
  const pages = await writtenPages();
  const text = pages.join('\n');
  expect(text).toContain('02/03/2001, Porto');
  expect(text).toContain('05/06/1980, Porto');
  expect(text).toContain('Fabio saw it.');
  expect(text).toContain(`(${kinshipCopy.formerSpouse.feminine})`);
});

test('keeps a child without a confirmed name out of the life line', () => {
  const placeholder = { isPlaceholder: true, shortBirth: 'n. 2001' };
  openWholePage({ family: familyWithPerson('child', placeholder) });
  const years = lifeEvents(personOf('father')).map(({ year }) => year);
  expect(years).not.toContain(2001);
});

test('writes a document of who is alive', async () => {
  const documents = [{ ...sampleDocument, modernText: 'With [Eva|aunt].', ownerIds: ['child'] }];
  const pages = await writtenPages(new Set([BookPart.DOCUMENTS]), bookFamily({ documents }));
  expect(pages.at(-1)).toContain('With Eva.');
});

test('marks a clue that has no owner in the tree', async () => {
  const documents = [{ ...sampleDocument, isClue: true, ownerIds: [], people: [] }];
  const pages = await writtenPages(new Set([BookPart.DOCUMENTS]), bookFamily({ documents }));
  expect(pages.at(-1)).toContain(bookTexts.clue);
});

test('writes the original and the current text of a document without the marks', async () => {
  const pages = await writtenPages(new Set([BookPart.DOCUMENTS]));
  expect(pages).toHaveLength(5);
  expect(pages.at(-1)).toContain('First Gil & line~ Second line');
  expect(pages.at(-1)).toContain('Sample text');
});

test('keeps a document with a long origin on one page for each sheet', async () => {
  const location = 'A shelf with a very long name. '.repeat(20);
  const documents = [{ ...sampleDocument, location }];
  const pages = await writtenPages(new Set([BookPart.DOCUMENTS]), bookFamily({ documents }));
  expect(pages).toHaveLength(5);
});

test('fails when the device draws no picture', async () => {
  openWholePage({ family: bookFamily() });
  FakeCanvas.picture = null;
  await expect(createdBook(choiceOf(every), showProgress, viewState.rootId)).rejects.toThrow(
    MissingCanvasError,
  );
});

test('continues a long note on the next page', async () => {
  const notes = Array.from({ length: 60 }, () => 'He told this story many times to everyone.');
  changes.set('grandmother', { isDeceased: true, notes });
  const pages = await writtenPages(new Set([BookPart.INDEX, BookPart.PEOPLE]));
  expect(pages.length).toBeGreaterThan(5);
});

test('mentions in the index the people of a document without images', async () => {
  const documents = [{ ...sampleDocument, ownerIds: ['child'], people: ['aunt'], sheets: [] }];
  const parts = new Set([BookPart.DOCUMENTS, BookPart.INDEX]);
  const pages = await writtenPages(parts, bookFamily({ documents }));
  expect(pages.at(-1)).toContain('Ana Clara do Bosque Lago');
});

test('goes on without an image that does not open', async () => {
  const sheet = {
    file: 'broken.webp',
    height: 1400,
    offset: 0,
    page: [0, 0, 1000, 1400],
    spine: 0,
    width: 1000,
  } as const;
  const documents = [{ ...sampleDocument, sheets: [sheet] }];
  const pages = await writtenPages(new Set([BookPart.DOCUMENTS]), bookFamily({ documents }));
  expect(pages.at(-2)).toContain(bookTexts.missingSheet);
  expect(pages.at(-1)).toContain('Sample text');
  const book = await createdBook(choiceOf([BookPart.DOCUMENTS]), showProgress, viewState.rootId);
  expect(book.missingSheetCount).toBe(1);
});

test('goes on when an image opens but cannot be drawn', async () => {
  await writtenPages(new Set([BookPart.INDEX]));
  const book = await createdBook(
    choiceOf([BookPart.DOCUMENTS]),
    loseTheCanvasOnDocuments,
    viewState.rootId,
  );
  expect(book.missingSheetCount).toBe(sampleDocument.sheets.length);
});

test('breaks a word longer than the line', async () => {
  const word = 'x'.repeat(400);
  const family = familyWithPerson('grandmother', { notes: [word] });
  const pages = await writtenPages(new Set([BookPart.PEOPLE]), family);
  const lines = pages.join('\n').split('\n');
  expect(lines.filter((line) => line.startsWith('xx')).length).toBeGreaterThan(1);
});

test('keeps a very long name inside its card of the tree', async () => {
  const name = Array.from({ length: 30 }, (_item, index) => `Zeno${String(index)}`).join(' ');
  const family = familyWithPerson('grandfather', { name });
  const pages = await writtenPages(new Set([BookPart.TREE]), family);
  const tree = pages.at(2);
  expect(tree).toContain('Zeno0');
  expect(tree).not.toContain('Zeno29');
});

test('tells how many images did not open', () => {
  const texts = [0, 1, 2].map((count) => readyText(count));
  expect(texts).toContain(bookTexts.ready);
  expect(new Set(texts).size).toBe(texts.length);
});

test('numbers the ancestors and tells what a paper calls a child', async () => {
  const filiations = [{ paper: 'batismo de 1930', told: Filiation.NATURAL }];
  const family = familyWithPerson('grandfather', { filiations, sex: Sex.MALE });
  const pages = await writtenPages(new Set([BookPart.PEOPLE, BookPart.INDEX]), family);
  const text = pages.join(' ');
  expect(text).toContain(ancestorNumberTexts.explanation('Ana Clara', ROOT_NUMBER).slice(0, 30));
  expect(text).toContain(bookNumberText(GRANDFATHER_NUMBER));
  expect(text).toContain('Filho natural, batismo de 1930');
});

test('tells every line of a repeated ancestor', async () => {
  const pages = await writtenPages(new Set([BookPart.PEOPLE]), familyOfCousins());
  const text = pages.join(' ');
  expect(text).toContain(
    bookRepeatedText(ancestorLines('child', 'elder').map(({ number }) => number)),
  );
});
