import type { FamilyDocument, Person } from '#source/client/family/family-types';
import type { BookPress } from '#source/client/scenes/book/book-press';
import type { BookChoice } from '#source/client/scenes/book/book-types';
import type { SamplePage } from '#source/client/scenes/book/sample-page';
import { ancestorNumber, ROOT_NUMBER } from '#source/client/family/ancestor-numbers';
import { family, personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { readableDocuments } from '#source/client/family/readable-documents';
import { ancestorDepths } from '#source/client/family/relatives';
import { bookPage } from '#source/client/scenes/book-film/book-volume';
import { coverSheet } from '#source/client/scenes/book-film/cover-sheet';
import { writeBranches } from '#source/client/scenes/book/book-branches';
import { writeColumns } from '#source/client/scenes/book/book-columns';
import { bookPeople } from '#source/client/scenes/book/book-content';
import { writeLegend } from '#source/client/scenes/book/book-legend';
import { bookYears } from '#source/client/scenes/book/book-people';
import { writeStories } from '#source/client/scenes/book/book-stories';
import { writeBookFan, writeBookTree } from '#source/client/scenes/book/book-tree';
import {
  bookColors,
  bookOrder,
  BookPart,
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { BookWriter } from '#source/client/scenes/book/book-writer';
import { writeDocument } from '#source/client/scenes/book/document-pages';
import { createdPdfPress } from '#source/client/scenes/book/pdf-press';
import { writePerson } from '#source/client/scenes/book/person-pages';
import { createdSamplePress } from '#source/client/scenes/book/sample-press';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import {
  bookIntroduction,
  bookNumberText,
  bookTexts,
  bookTitle,
  createdOnText,
  documentPhrase,
  treeTitle,
} from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { generationLevels } from '#source/client/views/generation-levels';

const shares = {
  documents: 0.3,
  finish: 0.95,
  index: 0.94,
  people: 0.2,
  sewing: 0.96,
  start: 0.06,
  stories: 0.16,
  tree: 0.12,
};
const SITE_LANGUAGE = 'pt-BR';

export async function countedDocuments(
  documents: ReadonlyArray<FamilyDocument>,
  rest: () => Promise<void>,
): Promise<ReadonlyMap<string, number>> {
  const writer = new BookWriter(await createdSamplePress());
  const pageCounts = new Map<string, number>();
  for (const familyDocument of documents) {
    await rest();
    const before = writer.pageNumber;
    await writeDocument(writer, familyDocument);
    pageCounts.set(familyDocument.id, writer.pageNumber - before);
  }
  return pageCounts;
}

export async function createdBook(
  choice: BookChoice,
  showProgress: ShowProgress,
  rootId: string,
): Promise<CreatedBook> {
  const { bytes, missingSheets } = await writtenBook(await createdPdfPress(), {
    choice,
    rest: restNever,
    rootId,
    showPages: ignorePages,
    showProgress,
  });
  return { bytes, missingSheetCount: missingSheets.length };
}

export async function sampledBook(
  choice: BookChoice,
  { rest, showPages }: Sampling,
  rootId: string,
): Promise<SampledBook> {
  const press = await createdSamplePress();
  const book = await writtenBook(press, {
    choice,
    rest,
    rootId,
    showPages: (written) => showPages(sampleOf(written, press.pages)),
    showProgress: rest,
  });
  return sampleOf(book, press.pages);
}

function ignorePages(): void {}

function restNever(): Promise<void> {
  return Promise.resolve();
}

function sampleOf(
  { branchPages, contents, documentPages, rootId, starts, writer }: Book,
  pages: ReadonlyArray<SamplePage>,
): SampledBook {
  const fan = contents.find(({ title }) => title === bookTexts.generationsTitle);
  return {
    branchPages,
    documentPages,
    fanPage: fan?.pageNumber ?? 1,
    pages,
    pagesOf: (id) => writer.pagesOf(id),
    rootId,
    starts,
  };
}

async function writtenBook(
  press: BookPress,
  { choice, rest, rootId, showPages, showProgress }: BookOrder,
): Promise<WrittenBook> {
  const writer = new BookWriter(press);
  const contents: BookSection[] = [];
  const missingSheets: string[] = [];
  const starts = new Map<BookPart, number>();
  await showProgress(shares.start, bookTexts.preparingCover);
  const branchPages: number[] = [];
  const book: Book = {
    branchPages,
    choice,
    contents,
    documentPages: new Map(),
    missingSheets,
    rest,
    rootId,
    showPages: () => showPages(book),
    starts,
    writer,
  };
  await writeCover(book);
  const contentsTop = writeIntroduction(book);
  const contentsPage = writer.pageNumber;
  for (const part of bookOrder.filter((each) => choice.parts.has(each))) {
    starts.set(part, writer.pageNumber + 1);
    await writePart(book, part, showProgress);
    book.showPages();
  }
  await showProgress(shares.finish, bookTexts.numberingPages);
  writeContents(book, contentsPage, contentsTop);
  await showProgress(shares.sewing, bookTexts.sewing);
  const bytes = await writer.finish(bookTitle(firstName(rootId)));
  return { ...book, bytes };
}

async function writePart(book: Book, part: BookPart, showProgress: ShowProgress): Promise<void> {
  switch (part) {
    case BookPart.DOCUMENTS:
      await writeDocuments(book, showProgress);
      break;
    case BookPart.INDEX:
      await showProgress(shares.index, bookTexts.preparingIndex);
      writeIndex(book);
      break;
    case BookPart.PEOPLE:
      await showProgress(shares.people, bookTexts.preparingPeople);
      await writePeople(book);
      break;
    case BookPart.STORIES:
      await showProgress(shares.stories, bookTexts.preparingStories);
      startSection(book, storiesTexts.title);
      book.branchPages.push(...(await writeStories(book.writer, book.rest)));
      break;
    case BookPart.TREE:
      await showProgress(shares.tree, bookTexts.preparingTree);
      await writeTreePages(book);
      break;
  }
}

function sortedPeople(rootId: string): ReadonlyArray<Person> {
  const depths = ancestorDepths(rootId);
  const depthOf = ({ id }: Person): number => depths.get(id) ?? Number.MAX_SAFE_INTEGER;
  return bookPeople().toSorted(
    (one, other) =>
      depthOf(one) - depthOf(other) || one.name.localeCompare(other.name, SITE_LANGUAGE),
  );
}

function startSection({ contents, writer }: Book, title: string): void {
  writer.startPage();
  contents.push({ pageNumber: writer.pageNumber, title });
}

function writeContents({ contents, writer }: Book, page: number, top: number): void {
  const style = textStyles.body;
  for (const [index, { pageNumber, title }] of contents.entries()) {
    const y = top + index * 20;
    const place = { width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
    writer.lineOnPage(page, { place, style, text: title, y });
    writer.lineOnPage(page, {
      place: { ...place, align: TextAlign.END },
      style,
      text: String(pageNumber),
      y,
    });
  }
}

async function writeCover({ rootId, writer }: Book): Promise<void> {
  const { height, width } = pageSize;
  const draw = (context: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void => {
    const leather = coverSheet(rootId, canvas.width / bookPage.width).canvas;
    context.drawImage(leather, 0, 0, canvas.width, canvas.height);
  };
  writer.startPage(bookColors.night, null);
  await writer.picture({ draw, scale: 3 }, { height, width, x: 0, y: 0 });
}

async function writeDocuments(book: Book, showProgress: ShowProgress): Promise<void> {
  const documents = readableDocuments().filter(({ id }) => book.choice.documentIds.has(id));
  for (const [index, familyDocument] of documents.entries()) {
    if (index === 0) {
      book.contents.push({ pageNumber: book.writer.pageNumber + 1, title: bookTexts.documents });
    }
    const written = index / documents.length;
    const share = shares.documents + (shares.index - shares.documents) * written;
    await showProgress(share, documentPhrase(written));
    const before = book.writer.pageNumber;
    const missing = await writeDocument(book.writer, familyDocument);
    book.documentPages.set(familyDocument.id, book.writer.pageNumber - before);
    book.missingSheets.push(...missing);
    if (index === 0) {
      book.showPages();
    }
  }
}

function writeGenerations(writer: BookWriter, rootId: string): void {
  const levels = [...generationLevels(rootId)].filter(
    ([id]) => personOf(id).isPlaceholder !== true,
  );
  const direct = new Set(ancestorDepths(rootId).keys());
  const order = [...new Set(levels.map(([, level]) => level))].toSorted(
    (one, other) => other - one,
  );
  for (const level of order) {
    const people = levels
      .flatMap(([id, ownLevel]) => (ownLevel === level ? [personOf(id)] : []))
      .toSorted(
        (one, other) =>
          Number(direct.has(other.id)) - Number(direct.has(one.id)) ||
          one.name.localeCompare(other.name, SITE_LANGUAGE),
      );
    writer.room(46);
    writer.rule();
    writer.skip(6);
    writer.write(generationHeading(level, rootId), textStyles.section);
    writeColumns(
      writer,
      people.map((person) => ({ end: bookYears(person) ?? '', id: person.id, name: person.name })),
    );
    writer.skip(8);
  }
}

function generationHeading(level: number, rootId: string): string {
  if (level === 0) {
    return viewCopy.rootGeneration(firstName(rootId)).heading;
  }
  return (level < 0 ? viewCopy.descendantGeneration(-level) : viewCopy.elderGeneration(level))
    .heading;
}

function writeIndex(book: Book): void {
  const { rootId, writer } = book;
  const entries = bookPeople()
    .toSorted((one, other) => one.name.localeCompare(other.name, SITE_LANGUAGE))
    .flatMap(({ id, name }) => {
      const pages = writer.pagesOf(id);
      const number = ancestorNumber(rootId, id);
      const numbered = number == null ? name : `${name}, ${bookNumberText(number)}`;
      return pages.length === 0 ? [] : [{ end: pages.join(', '), id, name: numbered }];
    });
  startSection(book, bookTexts.index);
  writer.write(bookTexts.index, textStyles.heading);
  writer.skip(8);
  writeColumns(writer, entries);
}

function writeIntroduction({ writer }: Book): number {
  writer.startPage();
  writer.write(bookTexts.howToRead, textStyles.heading);
  writer.skip(6);
  writer.write(bookIntroduction(bookPeople().length), textStyles.body);
  writer.skip(6);
  writer.write(ancestorNumberTexts.explanation(ROOT_NUMBER), textStyles.body);
  writer.skip(6);
  writer.write(viewCopy.joined(family().surnames), textStyles.caption);
  writeLegend(writer);
  writer.skip(14);
  const today = new Date().toLocaleDateString(SITE_LANGUAGE, { dateStyle: 'long' });
  writer.write(createdOnText(today), textStyles.caption);
  writer.skip(18);
  writer.write(bookTexts.contents, textStyles.section);
  return writer.top + 14;
}

async function writePeople(book: Book): Promise<void> {
  const { choice, rootId } = book;
  const people = sortedPeople(rootId).filter(({ id }) => choice.personIds.has(id));
  for (const [index, person] of people.entries()) {
    if (index === 0) {
      startSection(book, bookTexts.people);
    }
    await book.rest();
    writePerson(book.writer, rootId, person);
  }
}

async function writeTreePages(book: Book): Promise<void> {
  const { rest, rootId, writer } = book;
  startSection(book, treeTitle(firstName(rootId)));
  const centered = { align: TextAlign.CENTER, width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
  writer.write(treeTitle(firstName(rootId)), textStyles.heading, centered);
  const summits = writeBookTree(writer, { rootId, step: 122, top: 112 });
  writer.line(bookTexts.treeSides, 636, textStyles.caption, centered);
  if (summits.length > 0) {
    startSection(book, bookTexts.branches);
    await writeBranches({ rest, writer }, summits);
  }
  await rest();
  startSection(book, bookTexts.generationsTitle);
  writer.write(bookTexts.generationsTitle, textStyles.heading);
  writer.moveTo(writeBookFan(writer, rootId) + 18);
  writeGenerations(writer, rootId);
}

type Book = {
  branchPages: number[];
  choice: BookChoice;
  contents: BookSection[];
  documentPages: Map<string, number>;
  missingSheets: string[];
  rest: () => Promise<void>;
  rootId: string;
  showPages: () => void;
  starts: ReadonlyMap<BookPart, number>;
  writer: BookWriter;
};

type BookOrder = {
  choice: BookChoice;
  rest: () => Promise<void>;
  rootId: string;
  showPages: (book: Book) => void;
  showProgress: ShowProgress;
};

type BookSection = { pageNumber: number; title: string };

export type CreatedBook = { bytes: Uint8Array; missingSheetCount: number };

export type SampledBook = {
  branchPages: ReadonlyArray<number>;
  documentPages: ReadonlyMap<string, number>;
  fanPage: number;
  pages: ReadonlyArray<SamplePage>;
  pagesOf: (id: string) => ReadonlyArray<number>;
  rootId: string;
  starts: ReadonlyMap<BookPart, number>;
};

type Sampling = { rest: () => Promise<void>; showPages: (book: SampledBook) => void };

type ShowProgress = (share: number, text: string) => Promise<void>;

type WrittenBook = Book & WrittenFile;

type WrittenFile = { bytes: Uint8Array };
