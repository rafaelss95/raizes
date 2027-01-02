import type { FamilyDocument, TextPlace } from '#source/client/family/family-types';
import type { GlossaryEntry } from '#source/client/glossary/glossary-entries';
import type { SearchedWords, Word } from '#source/client/search/found-words';
import { TextPart } from '#source/client/family/document-text';
import { glossaryMatches } from '#source/client/glossary/glossary-matches';
import { isJoinedToNext, joinedText } from '#source/client/scenes/documents/line-joins';
import { sentencesOf } from '#source/client/scenes/documents/spoken-phrases';
import { summaryPlaces } from '#source/client/scenes/documents/text-places';
import { foundWords, wordsOf } from '#source/client/search/found-words';
import { documentTexts, isSignature } from '#source/client/texts/documents-texts';

const PERSON_PATTERN = /\[(?<name>[^|\]]+)\|(?<id>\w+)\]/gu;

export function readingTexts(
  familyDocument: FamilyDocument,
  searched: SearchedWords,
): ReadingTexts {
  const written = (items: ReadonlyArray<PlainItem>): ReadonlyArray<ReadingItem> =>
    markedItems(items, searched);
  const sentences = familyDocument.todayText?.sentences ?? [];
  const todayLines = written(todayItems(familyDocument));
  return {
    [TextPart.SUMMARY]: written(summaryItems(familyDocument)),
    [TextPart.TODAY]: todayLines.slice(0, sentences.length),
    [TextPart.TRANSCRIPTION]: written(transcribedItems(familyDocument)),
    oldWords: oldWords(todayLines.slice(sentences.length)),
  };
}

function closedItem(id: string, text: string): PlainItem {
  return plainItem(id, text, { isClosed: true });
}

function cutRuns(
  part: PlainRun,
  partStart: number,
  { closest, entries, words }: TextMarks,
): ReadonlyArray<ReadingRun> {
  const partEnd = partStart + part.text.length;
  const edges = [entries, words]
    .flat()
    .flatMap(({ end, start }) => [start, end].filter((edge) => edge > partStart && edge < partEnd));
  const cuts = [...new Set([partStart, ...edges, partEnd])].toSorted((one, other) => one - other);
  return cuts.slice(0, -1).map((start, index) => {
    const isInside = (span: Span): boolean => start >= span.start && start < span.end;
    const word = words.find((each) => isInside(each));
    return {
      entry: entries.find((each) => isInside(each))?.entry ?? null,
      isClosest: word != null && word === closest,
      isFound: word != null,
      personId: part.personId,
      start,
      text: part.text.slice(start - partStart, (cuts[index + 1] ?? partEnd) - partStart),
    };
  });
}

function entrySpans(text: string, closed: ReadonlyArray<Span>): ReadonlyArray<EntrySpan> {
  const marked = new Set<string>();
  return glossaryMatches(text).filter(({ end, entry: { id }, start }) => {
    const isClosed = closed.some((each) => start < each.end && end > each.start);
    if (isClosed || marked.has(id)) {
      return false;
    }
    marked.add(id);
    return true;
  });
}

function markedItems(
  items: ReadonlyArray<PlainItem>,
  searched: SearchedWords,
): ReadonlyArray<ReadingItem> {
  const placed = placedItems(items);
  const text = items.flatMap(({ gap, runs }) => [...runs.map((run) => run.text), gap]).join('');
  const closed = placed.flatMap(({ isClosed, runs }) =>
    runs.flatMap(({ run, start }) =>
      isClosed || run.personId != null ? [{ end: start + run.text.length, start }] : [],
    ),
  );
  const found = foundWords(wordsOf(text), searched);
  const marks = {
    closest: found?.closest.at(0) ?? null,
    entries: entrySpans(text, closed),
    words: found?.allWords ?? [],
  };
  return placed.map(({ gap, hasBreak, id, places, runs }) => ({
    gap,
    hasBreak,
    id,
    places,
    runs: runs.flatMap(({ run, start }) => cutRuns(run, start, marks)),
  }));
}

function oldWords([title, ...items]: ReadonlyArray<ReadingItem>): OldWords | null {
  const words: WrittenWord[] = [];
  for (const [index, term] of items.entries()) {
    const meaning = items[index + 1];
    if (index % 2 === 0 && meaning != null) {
      words.push({ meaning, term });
    }
  }
  return title == null ? null : { title, words };
}

function personRuns(text: string): ReadonlyArray<PlainRun> {
  const runs: PlainRun[] = [];
  let place = 0;
  for (const { 0: written, groups, index } of text.matchAll(PERSON_PATTERN)) {
    runs.push(
      { personId: null, text: text.slice(place, index) },
      { personId: groups?.id ?? null, text: groups?.name ?? '' },
    );
    place = index + written.length;
  }
  return [...runs, { personId: null, text: text.slice(place) }].filter(
    (run) => run.text.length > 0,
  );
}

function placedItems(items: ReadonlyArray<PlainItem>): ReadonlyArray<PlacedItem> {
  let length = 0;
  return items.map((item) => {
    const runs = item.runs.map((run) => {
      const start = length;
      length += run.text.length;
      return { run, start };
    });
    length += item.gap.length;
    return { ...item, runs };
  });
}

function plainItem(id: string, text: string, changes: Partial<PlainItem> = {}): PlainItem {
  return {
    gap: '',
    hasBreak: false,
    id,
    isClosed: false,
    places: [],
    runs: [{ personId: null, text }],
    ...changes,
  };
}

function summaryItems({ modernText, summaryLinks = [] }: FamilyDocument): ReadonlyArray<PlainItem> {
  return sentencesOf(modernText).map((sentence, index) =>
    plainItem(itemId(TextPart.SUMMARY, index), sentence, {
      places: summaryPlaces(sentence, summaryLinks),
    }),
  );
}

function todayItems({ todayText }: FamilyDocument): ReadonlyArray<PlainItem> {
  const { sentences = [], terms = [] } = todayText ?? {};
  const written = sentences.map(({ places, text }, index) =>
    plainItem(itemId(TextPart.TODAY, index), text, {
      gap: index === sentences.length - 1 ? '' : ' ',
      places,
    }),
  );
  const titles = terms.length === 0 ? [] : [closedItem('terms', documentTexts.oldWords)];
  const explained = terms.flatMap(({ meaning, term }, index) => [
    closedItem(`term-${String(index)}`, term),
    closedItem(`meaning-${String(index)}`, meaning),
  ]);
  return [written, titles, explained].flat();
}

function transcribedItems({ passages }: FamilyDocument): ReadonlyArray<PlainItem> {
  const written = passages.flatMap(({ lines }, passage) =>
    lines.map((line, index) => ({
      gap: isJoinedToNext(line) ? '' : ' ',
      hasBreak: isSignature(line.text),
      places: [{ firstLine: index, lastLine: index, passage }],
      runs: personRuns(joinedText(line.text, lines[index + 1])),
    })),
  );
  return written.map((item, index) => plainItem(itemId(TextPart.TRANSCRIPTION, index), '', item));
}

export function itemId(part: TextPart, index: number): string {
  return `${part}-${String(index)}`;
}

type EntrySpan = { end: number; entry: GlossaryEntry; start: number };

type ItemLook = { gap: string; hasBreak: boolean; id: string; places: ReadonlyArray<TextPlace> };

type OldWords = { title: ReadingItem; words: ReadonlyArray<WrittenWord> };

type PartTexts = Record<TextPart, ReadonlyArray<ReadingItem>>;

type PlacedItem = ItemLook & PlacedRuns;

type PlacedRun = { run: PlainRun; start: number };

type PlacedRuns = { isClosed: boolean; runs: ReadonlyArray<PlacedRun> };

type PlainItem = ItemLook & PlainRuns;

type PlainRun = { personId: string | null; text: string };

type PlainRuns = { isClosed: boolean; runs: ReadonlyArray<PlainRun> };

export type ReadingItem = ItemLook & ReadingRuns;

export type ReadingRun = {
  entry: GlossaryEntry | null;
  isClosest: boolean;
  isFound: boolean;
  personId: string | null;
  start: number;
  text: string;
};

type ReadingRuns = { runs: ReadonlyArray<ReadingRun> };

export type ReadingTexts = PartTexts & TodayWords;

type Span = { end: number; start: number };

type TextMarks = {
  closest: Word | null;
  entries: ReadonlyArray<EntrySpan>;
  words: ReadonlyArray<Word>;
};

type TodayWords = { oldWords: OldWords | null };

type WrittenWord = { meaning: ReadingItem; term: ReadingItem };
