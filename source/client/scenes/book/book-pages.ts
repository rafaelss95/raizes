import type { FamilyDocument, Person } from '#source/client/family/family-types';
import type { BookPress } from '#source/client/scenes/book/book-press';
import type { TextStyle } from '#source/client/scenes/book/book-types';
import type { SamplePage } from '#source/client/scenes/book/sample-page';
import { family, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { firstName } from '#source/client/family/names';
import { ancestorDepths } from '#source/client/family/relatives';
import { proofText } from '#source/client/panel/facts';
import { writeBranches } from '#source/client/scenes/book/book-branches';
import { writeColumns } from '#source/client/scenes/book/book-columns';
import { bookPeople, originalText, plainLine } from '#source/client/scenes/book/book-content';
import { bookProofColor, bookYears } from '#source/client/scenes/book/book-people';
import { writeSheet } from '#source/client/scenes/book/book-sheets';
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
import { createdPdfPress } from '#source/client/scenes/book/pdf-press';
import { writePerson, writeText } from '#source/client/scenes/book/person-pages';
import { createdSamplePress } from '#source/client/scenes/book/sample-press';
import { drawOpeningFrame } from '#source/client/scenes/opening/opening-drawing';
import { buildOpeningScene } from '#source/client/scenes/opening/opening-scene';
import {
  bookIntroduction,
  bookTexts,
  bookTitle,
  createdOnText,
  documentPhrase,
  treeTitle,
} from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { generationLevels } from '#source/client/views/generation-levels';

const legendProofs = [Proof.CERTIFICATE, Proof.INDEXED, Proof.FAMILY] as const;
const SETTLED_TIME = 3;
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
const surnamesText = { sizes: [11.5, 10.5, 9.5, 8.5, 7.5], smallestSize: 6.5 };
const cover = { footer: 210, scale: 3, titleTop: 505, top: 24 };

export async function createdBook(
  parts: ReadonlySet<BookPart>,
  showProgress: ShowProgress,
  rootId: string,
): Promise<CreatedBook> {
  const { bytes, missingSheets } = await writtenBook(await createdPdfPress(), {
    parts,
    rootId,
    showProgress,
  });
  return { bytes, missingSheetCount: missingSheets.length };
}

export async function sampledBook(
  parts: ReadonlySet<BookPart>,
  rest: () => Promise<void>,
  rootId: string,
): Promise<SampledBook> {
  const press = await createdSamplePress();
  const { branchPages, contents, pagesOf, starts } = await writtenBook(press, {
    parts,
    rootId,
    showProgress: rest,
  });
  const fan = contents.find(({ title }) => title === bookTexts.generationsTitle);
  return {
    branchPages,
    fanPage: fan?.pageNumber ?? 1,
    pages: press.pages,
    pagesOf,
    rootId,
    starts,
  };
}

async function writtenBook(
  press: BookPress,
  { parts, rootId, showProgress }: BookOrder,
): Promise<WrittenBook> {
  const writer = new BookWriter(press);
  const contents: BookSection[] = [];
  const missingSheets: string[] = [];
  const starts = new Map<BookPart, number>();
  await showProgress(shares.start, bookTexts.preparingCover);
  const branchPages: number[] = [];
  const book = { branchPages, contents, missingSheets, rootId, writer };
  await writeCover(book);
  const contentsTop = writeIntroduction(book);
  const contentsPage = writer.pageNumber;
  for (const part of bookOrder.filter((each) => parts.has(each))) {
    starts.set(part, writer.pageNumber + 1);
    await writePart(book, part, showProgress);
  }
  await showProgress(shares.finish, bookTexts.numberingPages);
  writeContents(book, contentsPage, contentsTop);
  await showProgress(shares.sewing, bookTexts.sewing);
  const bytes = await writer.finish(bookTitle(firstName(rootId)));
  const pagesOf = (id: string): ReadonlyArray<number> => writer.pagesOf(id);
  return { branchPages, bytes, contents, missingSheets, pagesOf, starts };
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
      writePeople(book);
      break;
    case BookPart.STORIES:
      await showProgress(shares.stories, bookTexts.preparingStories);
      startSection(book, storiesTexts.title);
      book.branchPages.push(...writeStories(book.writer));
      break;
    case BookPart.TREE:
      await showProgress(shares.tree, bookTexts.preparingTree);
      writeTreePages(book);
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
    const picture = document.createElement('canvas');
    const stage = { ...cover, canvas: picture, height, width };
    const scene = buildOpeningScene(rootId, stage);
    drawOpeningFrame(scene, scene.arrival + SETTLED_TIME, stage);
    Object.assign(context, { fillStyle: bookColors.night });
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  };
  writer.startPage(bookColors.night, null);
  await writer.picture({ draw, scale: cover.scale }, { height, width, x: 0, y: 0 });
  const centered = { align: TextAlign.CENTER, width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
  writer.moveTo(cover.titleTop);
  writer.write(
    bookTitle(firstName(rootId)),
    { ...textStyles.heading, color: bookColors.gold, lineHeight: 36, size: 31 },
    centered,
  );
  writer.skip(14);
  const surnames = viewCopy.joined(family().surnames);
  writer.write(surnames, surnamesStyle(writer, surnames), centered);
}

async function writeDocument(book: Book, familyDocument: FamilyDocument): Promise<void> {
  const { missingSheets, writer } = book;
  const { isClue, modernText, people, personId, sheets, title } = familyDocument;
  const mentionPeople = (): void => {
    for (const id of new Set([personId, people].flat())) {
      writer.mention(id);
    }
  };
  for (const { file } of sheets) {
    const isShown = await writeSheet(writer, file, familyDocument);
    if (!isShown) {
      missingSheets.push(file);
    }
    mentionPeople();
  }
  writer.startPage();
  if (sheets.length === 0) {
    mentionPeople();
  }
  writer.write(title, { ...textStyles.heading, lineHeight: 26, size: 20 });
  if (isClue === true) {
    writer.write(bookTexts.clue, textStyles.caption);
  }
  writeText(writer, bookTexts.documentOriginal, [plainLine(originalText(familyDocument))]);
  writeText(writer, bookTexts.documentNow, [plainLine(modernText)]);
}

async function writeDocuments(book: Book, showProgress: ShowProgress): Promise<void> {
  const { documents } = family();
  for (const [index, familyDocument] of documents.entries()) {
    if (index === 0) {
      book.contents.push({ pageNumber: book.writer.pageNumber + 1, title: bookTexts.documents });
    }
    const written = index / documents.length;
    const share = shares.documents + (shares.index - shares.documents) * written;
    await showProgress(share, documentPhrase(written));
    await writeDocument(book, familyDocument);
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
  const younger = viewCopy.descendantGeneration(-level) ?? viewCopy.youngerGeneration;
  return (level < 0 ? younger : viewCopy.elderGeneration(level)).heading;
}

function writeIndex(book: Book): void {
  const { writer } = book;
  const entries = bookPeople()
    .toSorted((one, other) => one.name.localeCompare(other.name, SITE_LANGUAGE))
    .flatMap(({ id, name }) => {
      const pages = writer.pagesOf(id);
      return pages.length === 0 ? [] : [{ end: pages.join(', '), id, name }];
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
  writer.skip(14);
  writer.write(bookTexts.legend, textStyles.section);
  for (const proof of legendProofs) {
    writer.circle(pageSize.side + 4, writer.top + 8, 3, { fill: bookProofColor(proof) });
    writer.write(proofText(proof), textStyles.body, {
      width: CONTENT_WIDTH_IN_POINTS - 16,
      x: pageSize.side + 16,
    });
  }
  writer.skip(14);
  const today = new Date().toLocaleDateString(SITE_LANGUAGE, { dateStyle: 'long' });
  writer.write(createdOnText(today), textStyles.caption);
  writer.skip(18);
  writer.write(bookTexts.contents, textStyles.section);
  return writer.top + 14;
}

function surnamesStyleOf(size: number): TextStyle {
  return { ...textStyles.body, color: bookColors.cream, lineHeight: size * 1.3, size };
}

function surnamesStyle(writer: BookWriter, surnames: string): TextStyle {
  const free = pageSize.height - pageSize.bottom - writer.top;
  const fitting = surnamesText.sizes.find((size) => {
    const style = surnamesStyleOf(size);
    const lines = writer.wrapped(surnames, style, CONTENT_WIDTH_IN_POINTS);
    return lines.length * style.lineHeight <= free;
  });
  return surnamesStyleOf(fitting ?? surnamesText.smallestSize);
}

function writePeople(book: Book): void {
  const { rootId } = book;
  for (const [index, person] of sortedPeople(rootId).entries()) {
    if (index === 0) {
      startSection(book, bookTexts.people);
    }
    writePerson(book.writer, rootId, person);
  }
}

function writeTreePages(book: Book): void {
  const { rootId, writer } = book;
  startSection(book, treeTitle(firstName(rootId)));
  const centered = { align: TextAlign.CENTER, width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
  writer.write(treeTitle(firstName(rootId)), textStyles.heading, centered);
  const summits = writeBookTree(writer, { rootId, step: 122, top: 112 });
  writer.line(bookTexts.treeSides, 636, textStyles.caption, centered);
  if (summits.length > 0) {
    startSection(book, bookTexts.branches);
    writeBranches(writer, summits);
  }
  startSection(book, bookTexts.generationsTitle);
  writer.write(bookTexts.generationsTitle, textStyles.heading);
  writer.moveTo(writeBookFan(writer, rootId) + 18);
  writeGenerations(writer, rootId);
}

type Book = {
  branchPages: number[];
  contents: BookSection[];
  missingSheets: string[];
  rootId: string;
  writer: BookWriter;
};

type BookOrder = { parts: ReadonlySet<BookPart>; rootId: string; showProgress: ShowProgress };

type BookSection = { pageNumber: number; title: string };

export type CreatedBook = { bytes: Uint8Array; missingSheetCount: number };

export type SampledBook = {
  branchPages: ReadonlyArray<number>;
  fanPage: number;
  pages: ReadonlyArray<SamplePage>;
  pagesOf: (id: string) => ReadonlyArray<number>;
  rootId: string;
  starts: ReadonlyMap<BookPart, number>;
};

type ShowProgress = (share: number, text: string) => Promise<void>;

type WrittenBook = {
  branchPages: ReadonlyArray<number>;
  bytes: Uint8Array;
  contents: ReadonlyArray<BookSection>;
  missingSheets: ReadonlyArray<string>;
  pagesOf: (id: string) => ReadonlyArray<number>;
  starts: ReadonlyMap<BookPart, number>;
};
