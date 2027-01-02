import type { FamilyDocument } from '#source/client/family/family-types';
import type { FoundWords, SearchedWords, Word } from '#source/client/search/found-words';
import { foundWords, wordsOf } from '#source/client/search/found-words';

const JOINED_PATTERN = /[~-]$/u;
const PERSON_PATTERN = /\[([^|\]]+)\|\w+\]/gu;
const readTexts = new WeakMap<FamilyDocument, ReadonlyArray<SearchedText>>();

export enum FoundPart {
  SUMMARY = 'summary',
  TITLE = 'title',
  TODAY = 'today',
  TRANSCRIPTION = 'transcription',
}

export function documentHit(
  familyDocument: FamilyDocument,
  searched: SearchedWords,
): DocumentHit | null {
  if (searched.length === 0) {
    return null;
  }
  for (const { words, written } of searchedTexts(familyDocument)) {
    const { part, places, text } = written;
    const found = foundWords(words, searched);
    if (found != null) {
      const start = found.closest.at(0)?.start ?? 0;
      return { found, part, place: placeAt(places, start), text };
    }
  }
  return null;
}

function placeAt(places: ReadonlyArray<TextPlace>, start: number): FoundPlace | null {
  const place = places.find((each) => start >= each.start && start < each.end);
  if (place == null) {
    return null;
  }
  const { lineIndex, passageIndex } = place;
  return { lineIndex, passageIndex };
}

function searchedTexts(familyDocument: FamilyDocument): ReadonlyArray<SearchedText> {
  const known = readTexts.get(familyDocument);
  if (known != null) {
    return known;
  }
  const texts = writtenTexts(familyDocument).map((written) => ({
    words: wordsOf(written.text),
    written,
  }));
  readTexts.set(familyDocument, texts);
  return texts;
}

export function writtenTexts(familyDocument: FamilyDocument): ReadonlyArray<WrittenText> {
  return [
    transcription(familyDocument),
    todayText(familyDocument),
    summary(familyDocument),
    { part: FoundPart.TITLE, places: [], text: familyDocument.title },
  ];
}

function summary({ modernText, summaryLinks = [] }: FamilyDocument): WrittenText {
  const places = summaryLinks.flatMap(({ firstLine, passage, text }) => {
    const start = modernText.indexOf(text);
    return start === -1
      ? []
      : [{ end: start + text.length, lineIndex: firstLine, passageIndex: passage, start }];
  });
  return { part: FoundPart.SUMMARY, places, text: modernText };
}

function todayText({ todayText: today }: FamilyDocument): WrittenText {
  const places: TextPlace[] = [];
  let text = '';
  for (const sentence of today?.sentences ?? []) {
    const start = text.length;
    text += `${sentence.text} `;
    const [place] = sentence.places;
    if (place != null) {
      const { firstLine, passage } = place;
      places.push({ end: text.length, lineIndex: firstLine, passageIndex: passage, start });
    }
  }
  return { part: FoundPart.TODAY, places, text: text.trimEnd() };
}

function transcription({ passages }: FamilyDocument): WrittenText {
  const places: TextPlace[] = [];
  let text = '';
  for (const [passageIndex, { lines }] of passages.entries()) {
    for (const [lineIndex, line] of lines.entries()) {
      const start = text.length;
      const plain = line.text.replaceAll(PERSON_PATTERN, '$1');
      text += JOINED_PATTERN.test(plain) ? plain.replace(JOINED_PATTERN, '') : `${plain} `;
      places.push({ end: text.length, lineIndex, passageIndex, start });
    }
  }
  return { part: FoundPart.TRANSCRIPTION, places, text: text.trimEnd() };
}

export type DocumentHit = {
  found: FoundWords;
  part: FoundPart;
  place: FoundPlace | null;
  text: string;
};

type FoundPlace = { lineIndex: number; passageIndex: number };

type SearchedText = { words: ReadonlyArray<Word>; written: WrittenText };

type TextPlace = { end: number; lineIndex: number; passageIndex: number; start: number };

type WrittenText = { part: FoundPart; places: ReadonlyArray<TextPlace>; text: string };
