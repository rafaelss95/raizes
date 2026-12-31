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
  for (const { part, places, text, words } of searchedTexts(familyDocument)) {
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
  const { end, lineIndex, passageIndex } = place;
  return { lineIndex, passageIndex, share: (start - place.start) / (end - place.start) };
}

function searchedText(
  part: FoundPart,
  text: string,
  places: ReadonlyArray<TextPlace> = [],
): SearchedText {
  return { part, places, text, words: wordsOf(text) };
}

function searchedTexts(familyDocument: FamilyDocument): ReadonlyArray<SearchedText> {
  const known = readTexts.get(familyDocument);
  if (known != null) {
    return known;
  }
  const texts = [
    transcription(familyDocument),
    todayText(familyDocument),
    summary(familyDocument),
    searchedText(FoundPart.TITLE, familyDocument.title),
  ];
  readTexts.set(familyDocument, texts);
  return texts;
}

function summary({ modernText, summaryLinks = [] }: FamilyDocument): SearchedText {
  const places = summaryLinks.flatMap(({ firstLine, passage, text }) => {
    const start = modernText.indexOf(text);
    return start === -1
      ? []
      : [{ end: start + text.length, lineIndex: firstLine, passageIndex: passage, start }];
  });
  return searchedText(FoundPart.SUMMARY, modernText, places);
}

function todayText({ todayText: today }: FamilyDocument): SearchedText {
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
  return searchedText(FoundPart.TODAY, text.trimEnd(), places);
}

function transcription({ passages }: FamilyDocument): SearchedText {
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
  return searchedText(FoundPart.TRANSCRIPTION, text.trimEnd(), places);
}

export type DocumentHit = {
  found: FoundWords;
  part: FoundPart;
  place: FoundPlace | null;
  text: string;
};

export type FoundPlace = { lineIndex: number; passageIndex: number; share: number };

type SearchedText = {
  part: FoundPart;
  places: ReadonlyArray<TextPlace>;
  text: string;
  words: ReadonlyArray<Word>;
};

type TextPlace = { end: number; lineIndex: number; passageIndex: number; start: number };
