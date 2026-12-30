import type { FamilyDocument, Person } from '#source/client/family/family-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { family, personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { kinshipLabel } from '#source/client/family/kinship';
import { firstName, initials } from '#source/client/family/names';
import { ancestorDepths } from '#source/client/family/relatives';
import { proofText } from '#source/client/panel/facts';
import { writeBranches } from '#source/client/scenes/book/book-branches';
import { writeColumns } from '#source/client/scenes/book/book-columns';
import { bookPeople, originalText, plainLine } from '#source/client/scenes/book/book-content';
import {
  bookProofColor,
  bookYears,
  lifeEvents,
  personFacts,
} from '#source/client/scenes/book/book-people';
import { jpegOf } from '#source/client/scenes/book/book-pictures';
import { writeSheet } from '#source/client/scenes/book/book-sheets';
import { writeStories } from '#source/client/scenes/book/book-stories';
import { writeBookFan, writeBookTree } from '#source/client/scenes/book/book-tree';
import {
  bookColors,
  BookPart,
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  TextAlign,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { createdWriter } from '#source/client/scenes/book/book-writer';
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

const facts = { label: 86 };
const legendProofs = [Proof.CERTIFICATE, Proof.INDEXED, Proof.FAMILY] as const;
const LAST_SHARED_TOP = 340;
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
const cover = { footer: 210, scale: 3, titleTop: 505, top: 24 };

export async function createdBook(
  parts: ReadonlySet<BookPart>,
  showProgress: ShowProgress,
  rootId: string,
): Promise<CreatedBook> {
  const writer = await createdWriter();
  const contents: BookSection[] = [];
  const missingSheets: string[] = [];
  await showProgress(shares.start, bookTexts.preparingCover);
  const book = { contents, missingSheets, rootId, writer };
  await writeCover(book);
  const contentsTop = writeIntroduction(book);
  if (parts.has(BookPart.TREE)) {
    await showProgress(shares.tree, bookTexts.preparingTree);
    writeTreePages(book);
  }
  if (parts.has(BookPart.STORIES)) {
    await showProgress(shares.stories, bookTexts.preparingStories);
    startSection(book, storiesTexts.title);
    writeStories(writer);
  }
  if (parts.has(BookPart.PEOPLE)) {
    await showProgress(shares.people, bookTexts.preparingPeople);
    writePeople(book);
  }
  if (parts.has(BookPart.DOCUMENTS)) {
    await writeDocuments(book, showProgress);
  }
  if (parts.has(BookPart.INDEX)) {
    await showProgress(shares.index, bookTexts.preparingIndex);
    writeIndex(book);
  }
  await showProgress(shares.finish, bookTexts.numberingPages);
  writeContents(book, contentsTop);
  await showProgress(shares.sewing, bookTexts.sewing);
  const bytes = await writer.finish(bookTitle(firstName(rootId)));
  return { bytes, missingSheetCount: missingSheets.length };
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

function writeContents({ contents, writer }: Book, top: number): void {
  const style = textStyles.body;
  for (const [index, { pageNumber, title }] of contents.entries()) {
    const y = top + index * 20;
    const place = { width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
    writer.lineOnPage(2, { place, style, text: title, y });
    writer.lineOnPage(2, {
      place: { ...place, align: TextAlign.END },
      style,
      text: String(pageNumber),
      y,
    });
  }
}

async function writeCover({ rootId, writer }: Book): Promise<void> {
  const { height, width } = pageSize;
  const picture = document.createElement('canvas');
  const stage = { ...cover, canvas: picture, height, width };
  const scene = buildOpeningScene(rootId, stage);
  drawOpeningFrame(scene, scene.arrival + SETTLED_TIME, stage);
  const size = { height: height * cover.scale, width: width * cover.scale };
  const bytes = await jpegOf(size, (context, canvas) => {
    Object.assign(context, { fillStyle: bookColors.night });
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  });
  writer.startPage(bookColors.night, null);
  await writer.image(bytes, { height, width, x: 0, y: 0 });
  const centered = { align: TextAlign.CENTER, width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
  writer.moveTo(cover.titleTop);
  writer.write(
    bookTitle(firstName(rootId)),
    { ...textStyles.heading, color: bookColors.gold, lineHeight: 36, size: 31 },
    centered,
  );
  writer.skip(14);
  const surnames = viewCopy.joined(family().surnames);
  writer.write(surnames, { ...textStyles.body, color: bookColors.cream }, centered);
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

function writeLife(writer: BookWriter, person: Person): void {
  const events = lifeEvents(person);
  if (events.length < 2) {
    return;
  }
  writer.skip(14);
  writer.room(60);
  writer.write(bookTexts.life, textStyles.section);
  const step = 17;
  for (const [index, { age, text, year }] of events.entries()) {
    writer.room(step);
    const y = writer.top + 9;
    if (index > 0 && writer.top > pageSize.top) {
      writer.rectangle(
        { height: step, width: 1.4, x: pageSize.side + 3.3, y: y - step },
        { fill: bookColors.accent },
      );
    }
    writer.circle(pageSize.side + 4, y, 3, { fill: bookColors.accent });
    const line = { width: CONTENT_WIDTH_IN_POINTS, x: pageSize.side };
    const yearStyle = { ...textStyles.section, color: bookColors.ink, size: 10.5 };
    writer.line(String(year), y + 3.5, yearStyle, { ...line, x: line.x + 18 });
    writer.line(text, y + 3.5, { ...textStyles.body, size: 10.5 }, { ...line, x: line.x + 56 });
    writer.line(age, y + 3.5, textStyles.label, { ...line, align: TextAlign.END });
    writer.skip(step);
  }
}

function writePeople(book: Book): void {
  const { rootId } = book;
  for (const [index, person] of sortedPeople(rootId).entries()) {
    if (index === 0) {
      startSection(book, bookTexts.people);
    }
    writePerson(book, person);
  }
}

function writePerson({ rootId, writer }: Book, person: Person): void {
  const { id, name, notes } = person;
  if (writer.top > LAST_SHARED_TOP) {
    writer.startPage();
  } else {
    writer.skip(36);
  }
  const start = writer.top;
  writer.mention(id);
  const face = { radius: 28, x: pageSize.side + 28 };
  writer.circle(face.x, writer.top + face.radius, face.radius, { border: bookColors.accent });
  const faceStyle = { ...textStyles.heading, color: bookColors.accent, size: 18 };
  writer.line(initials(name), writer.top + face.radius + 6, faceStyle, {
    align: TextAlign.CENTER,
    width: face.radius * 2,
    x: pageSize.side,
  });
  const place = { width: CONTENT_WIDTH_IN_POINTS - 72, x: pageSize.side + 72 };
  writer.skip(6);
  writer.write(name, { ...textStyles.heading, lineHeight: 24, size: 20 }, place);
  const kinship = [kinshipOf(rootId, id), bookYears(person) ?? ''].filter(
    (text) => text.length > 0,
  );
  writer.write(kinship.join(', '), textStyles.caption, place);
  writer.moveTo(Math.max(writer.top, start + face.radius * 2) + 16);
  for (const { label, proof, text } of personFacts(person)) {
    const style = { ...textStyles.body, lineHeight: 14, size: 10.5 };
    const width = CONTENT_WIDTH_IN_POINTS - facts.label - 16;
    writer.room(Math.min(3, writer.wrapped(text, style, width).length) * style.lineHeight + 8);
    writer.rule();
    writer.skip(4);
    writer.line(label, writer.top + 10, { ...textStyles.label, size: 9 });
    const dotX = pageSize.width - pageSize.side - 4;
    writer.circle(dotX, writer.top + 7, 2.6, { fill: bookProofColor(proof) });
    writer.write(text, style, { width, x: pageSize.side + facts.label });
    writer.skip(4);
  }
  writeLife(writer, person);
  writeText(writer, bookTexts.notes, notes);
}

function kinshipOf(rootId: string, id: string): string {
  return id === rootId ? '' : viewCopy.ofPerson(kinshipLabel(rootId, id), firstName(rootId));
}

function writeText(writer: BookWriter, title: string, texts: ReadonlyArray<string>): void {
  if (texts.every((text) => text.length === 0)) {
    return;
  }
  writer.skip(14);
  writer.room(50);
  writer.write(title, textStyles.section);
  for (const text of texts) {
    writer.write(text, textStyles.body);
    writer.skip(5);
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
  contents: BookSection[];
  missingSheets: string[];
  rootId: string;
  writer: BookWriter;
};

type BookSection = { pageNumber: number; title: string };

export type CreatedBook = { bytes: Uint8Array; missingSheetCount: number };

type ShowProgress = (share: number, text: string) => Promise<void>;
