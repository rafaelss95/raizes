import type { SampledBook } from '#source/client/scenes/book/book-pages';
import { personOf } from '#source/client/family/family-store';
import { readableDocuments } from '#source/client/family/readable-documents';
import { bookPeople } from '#source/client/scenes/book/book-content';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookTexts, sampleTexts } from '#source/client/texts/book-texts';
import { storiesTexts } from '#source/client/texts/stories-texts';

export enum SampleName {
  COVER = 'cover',
  DOCUMENT = 'document',
  FAN = 'fan',
  INDEX = 'index',
  PARENT = 'parent',
  PERSON = 'person',
  SECOND_STORY = 'second-story',
  STORY = 'story',
  TRANSCRIPTION = 'transcription',
  TREE = 'tree',
}

export const samples = [
  { name: SampleName.COVER, part: BookPart.TREE, title: sampleTexts.cover },
  { name: SampleName.TREE, part: BookPart.TREE, title: sampleTexts.tree },
  { name: SampleName.FAN, part: BookPart.TREE, title: bookTexts.fanTitle },
  { name: SampleName.STORY, part: BookPart.STORIES, title: storiesTexts.title },
  { name: SampleName.SECOND_STORY, part: BookPart.STORIES, title: storiesTexts.title },
  { name: SampleName.PERSON, part: BookPart.PEOPLE, title: bookTexts.people },
  { name: SampleName.PARENT, part: BookPart.PEOPLE, title: bookTexts.people },
  { name: SampleName.DOCUMENT, part: BookPart.DOCUMENTS, title: bookTexts.documents },
  { name: SampleName.TRANSCRIPTION, part: BookPart.DOCUMENTS, title: bookTexts.documents },
  { name: SampleName.INDEX, part: BookPart.INDEX, title: bookTexts.index },
] as const;
const pageFinders = new Map<SampleName, PageFinder>([
  [SampleName.COVER, (): number => 1],
  [SampleName.FAN, (_start, { fanPage }): number => fanPage],
  [SampleName.PARENT, parentPage],
  [SampleName.SECOND_STORY, (start, { branchPages: [, second] }): number => second ?? start],
  [SampleName.TRANSCRIPTION, (start): number => start + firstSheetCount()],
]);

export function sampleParentId(rootId: string): string {
  const { father, mother } = personOf(rootId);
  const written = new Set(bookPeople().map(({ id }) => id));
  return [father, mother].find((id) => id != null && written.has(id)) ?? rootId;
}

export function samplePageNumber({ name, part }: Sample, book: SampledBook): number {
  const start = book.starts.get(part) ?? 1;
  return pageFinders.get(name)?.(start, book) ?? start;
}

function firstSheetCount(): number {
  const [first] = readableDocuments();
  return first?.sheets.length ?? 0;
}

function parentPage(start: number, { pagesOf, rootId, starts }: SampledBook): number {
  const end = Math.min(...[...starts.values()].filter((page) => page > start));
  const pages = pagesOf(sampleParentId(rootId));
  return pages.find((page) => page > start && page < end) ?? start + 1;
}

type PageFinder = (start: number, book: SampledBook) => number;

export type Sample = { name: SampleName; part: BookPart; title: string };
