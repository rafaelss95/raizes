import type { SampledBook } from '#source/client/scenes/book/book-pages';
import { family, personOf } from '#source/client/family/family-store';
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
  {
    label: sampleTexts.cover,
    name: SampleName.COVER,
    part: BookPart.TREE,
    title: sampleTexts.cover,
  },
  { label: sampleTexts.tree, name: SampleName.TREE, part: BookPart.TREE, title: sampleTexts.tree },
  { label: sampleTexts.fan, name: SampleName.FAN, part: BookPart.TREE, title: bookTexts.fanTitle },
  {
    label: storiesTexts.title,
    name: SampleName.STORY,
    part: BookPart.STORIES,
    title: storiesTexts.title,
  },
  { label: '', name: SampleName.SECOND_STORY, part: BookPart.STORIES, title: storiesTexts.title },
  {
    label: sampleTexts.people,
    name: SampleName.PERSON,
    part: BookPart.PEOPLE,
    title: bookTexts.people,
  },
  { label: '', name: SampleName.PARENT, part: BookPart.PEOPLE, title: bookTexts.people },
  {
    label: sampleTexts.documents,
    name: SampleName.DOCUMENT,
    part: BookPart.DOCUMENTS,
    title: bookTexts.documents,
  },
  {
    label: '',
    name: SampleName.TRANSCRIPTION,
    part: BookPart.DOCUMENTS,
    title: bookTexts.documents,
  },
  {
    label: sampleTexts.index,
    name: SampleName.INDEX,
    part: BookPart.INDEX,
    title: bookTexts.index,
  },
] as const;
const pageFinders = new Map<SampleName, PageFinder>([
  [SampleName.COVER, (): number => 1],
  [SampleName.FAN, (_start, { fanPage }): number => fanPage],
  [SampleName.PARENT, personPage],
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
  const [first] = family().documents;
  return first?.sheets.length ?? 0;
}

function personPage(start: number, { pagesOf, rootId }: SampledBook): number {
  return pagesOf(sampleParentId(rootId)).find((page) => page >= start) ?? start;
}

type PageFinder = (start: number, book: SampledBook) => number;

export type Sample = { label: string; name: SampleName; part: BookPart; title: string };
