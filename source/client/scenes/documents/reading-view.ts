import type { FamilyDocument, TextPlace } from '#source/client/family/family-types';
import type { ReadingProgress } from '#source/client/scenes/documents/reading-progress';
import type { LinePlace } from '#source/client/scenes/documents/reading-script';
import type { ReadingSpeed } from '#source/client/scenes/documents/reading-speed';
import type { ReadingItem, ReadingTexts } from '#source/client/scenes/documents/reading-texts';
import type { SpokenView } from '#source/client/scenes/documents/spoken-reading';
import { TextPart } from '#source/client/family/document-text';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { isMarkedLine } from '#source/client/scenes/documents/place-mark';
import { chosenSpeed } from '#source/client/scenes/documents/reading-speed';
import { itemId } from '#source/client/scenes/documents/reading-texts';
import { silentReading } from '#source/client/scenes/documents/spoken-reading';
import { documentTexts } from '#source/client/texts/documents-texts';

const waitTexts = {
  [PictureState.BROKEN]: documentTexts.failure,
  [PictureState.LOADING]: documentTexts.opening,
  [PictureState.READY]: null,
  [PictureState.WAITING]: documentTexts.opening,
} satisfies Record<PictureState, string | null>;

export enum ReadingMark {
  ALOUD = 'read-aloud',
  CHOSEN = 'marked',
  POINTED = 'pointed',
  READ = 'line-read',
  READING = 'line-reading',
}

export enum ScrollGoal {
  END = 'end',
  FOUND = 'found',
  READING_LINE = 'reading-line',
  SPOKEN = 'spoken',
  TABS = 'tabs',
  TOP = 'top',
}

export function aloudIds({ isGuiding, part, phrase }: SpokenView): ReadonlyArray<string> {
  if (isGuiding || part == null || phrase == null) {
    return [];
  }
  const { firstItem, itemCount } = phrase;
  return Array.from({ length: itemCount }, (_item, index) => itemId(part, firstItem + index));
}

export function firstView(texts: ReadingTexts): ReadingView {
  return {
    chosenIds: new Set(),
    isFinished: false,
    picture: PictureState.WAITING,
    pointed: null,
    progress: null,
    speed: chosenSpeed(),
    spoken: silentReading,
    tab: TextPart.TRANSCRIPTION,
    texts,
  };
}

export function marksOf(view: ReadingView): (item: ReadingItem, line?: number | null) => string {
  const { chosenIds, pointed, progress, spoken } = view;
  const aloud = new Set(aloudIds(spoken));
  return ({ id, places }, line = null) => {
    const isMarked = {
      [ReadingMark.ALOUD]: aloud.has(id),
      [ReadingMark.CHOSEN]: chosenIds.has(id),
      [ReadingMark.POINTED]: isPointedLine(places, pointed),
      [ReadingMark.READ]: line != null && line < (progress?.readCount ?? 0),
      [ReadingMark.READING]: line != null && line === progress?.readingIndex,
    } satisfies Record<ReadingMark, boolean>;
    return Object.values(ReadingMark)
      .filter((mark) => isMarked[mark])
      .join(' ');
  };
}

export function skipText(
  { isFinished, picture }: ReadingView,
  { familyDocument, isLocked }: ReadSession,
): string | null {
  if (isLocked) {
    return documentTexts.openAsYourself;
  }
  switch (picture) {
    case PictureState.BROKEN:
      return documentTexts.tryAgain;
    case PictureState.LOADING:
    case PictureState.READY:
    case PictureState.WAITING:
      if (familyDocument.passages.length === 0) {
        return null;
      }
      return isFinished ? documentTexts.readAgain : documentTexts.skip;
  }
}

export function waitText(picture: PictureState, isLocked: boolean): string | null {
  return isLocked ? null : waitTexts[picture];
}

function isPointedLine(places: ReadonlyArray<TextPlace>, pointed: LinePlace | null): boolean {
  return pointed != null && isMarkedLine(places, pointed.passageIndex, pointed.lineIndex);
}

type ReadSession = { familyDocument: FamilyDocument; isLocked: boolean };

export type ReadingScroll = { goal: ScrollGoal; id: string | null };

export type ReadingView = {
  chosenIds: ReadonlySet<string>;
  isFinished: boolean;
  picture: PictureState;
  pointed: LinePlace | null;
  progress: ReadingProgress | null;
  speed: ReadingSpeed;
  spoken: SpokenView;
  tab: TextPart;
  texts: ReadingTexts;
};
