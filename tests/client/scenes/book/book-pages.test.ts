import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { setViewer } from '#source/client/app/viewer';
import { personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { createdBook } from '#source/client/scenes/book/book-pages';
import { lifeEvents, personFacts } from '#source/client/scenes/book/book-people';
import { BookPart } from '#source/client/scenes/book/book-types';
import {
  bookTexts,
  bookTitle,
  treeTitle,
  writingDocumentText,
} from '#source/client/texts/book-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { MissingCanvasError } from '#source/errors/missing-canvas-error';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import { FakeCanvas } from '#tests/client/scenes/fakes/fake-canvas';
import { FakeImage } from '#tests/client/scenes/fakes/fake-image';
import { pageTexts } from '#tests/client/scenes/fakes/pdf-pages';
import { familyWithPerson, sampleDocument, sceneFamily } from '#tests/support/scene-family';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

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
  return pageTexts(await createdBook(parts, showProgress));
}

beforeEach(() => {
  showProgress.mockClear();
});

test('writes the cover, the tree, the people, the documents, and the index', async () => {
  const pages = await writtenPages();
  const [cover, introduction, tree, generations] = pages;
  expect(cover).toContain(bookTitle('Ana Clara'));
  expect(introduction).toContain(bookTexts.howToRead);
  expect(introduction).toContain(bookTexts.documents);
  expect(tree).toContain(treeTitle('Ana Clara'));
  expect(generations).toContain(bookTexts.generationsTitle);
  expect(pages.at(-1)).toContain(bookTexts.index);
  const shares = showProgress.mock.calls.map(([share]) => share);
  expect(shares).toStrictEqual(shares.toSorted((one, other) => one - other));
  expect(showProgress.mock.calls.map(([, text]) => text)).toStrictEqual([
    bookTexts.preparing,
    bookTexts.preparingTree,
    bookTexts.preparingPeople,
    writingDocumentText(1, 1),
    bookTexts.finishing,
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
  expect(text).toContain(panelCopy.formerSpouse);
});

test('keeps a child without a confirmed name out of the life line', () => {
  const placeholder = { isPlaceholder: true, shortBirth: 'n. 2001' };
  openWholePage({ family: familyWithPerson('child', placeholder) });
  const years = lifeEvents(personOf('father')).map(({ year }) => year);
  expect(years).not.toContain(2001);
});

test('writes a document of who is alive', async () => {
  const documents = [{ ...sampleDocument, modernText: 'With [Eva|aunt].', personId: 'child' }];
  const pages = await writtenPages(new Set([BookPart.DOCUMENTS]), bookFamily({ documents }));
  expect(pages.at(-1)).toContain('With Eva.');
});

test('marks a clue that has no owner in the tree', async () => {
  const documents = [{ ...sampleDocument, isClue: true, people: [], personId: '' }];
  const pages = await writtenPages(new Set([BookPart.DOCUMENTS]), bookFamily({ documents }));
  expect(pages.at(-1)).toContain(bookTexts.clue);
});

test('writes the original and the current text of a document without the marks', async () => {
  const pages = await writtenPages(new Set([BookPart.DOCUMENTS]));
  expect(pages).toHaveLength(5);
  expect(pages.at(-1)).toContain('First Gil & line~ Second line');
  expect(pages.at(-1)).toContain('Sample text');
});

test('fails when the device draws no picture', async () => {
  openWholePage({ family: bookFamily() });
  FakeCanvas.picture = null;
  await expect(createdBook(every, showProgress)).rejects.toThrow(MissingCanvasError);
});

test('continues a long note on the next page', async () => {
  const notes = Array.from({ length: 60 }, () => 'He told this story many times to everyone.');
  changes.set('grandmother', { isDeceased: true, notes });
  const pages = await writtenPages(new Set([BookPart.INDEX, BookPart.PEOPLE]));
  expect(pages.length).toBeGreaterThan(5);
});
