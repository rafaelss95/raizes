import type { ReviewPage } from '#source/client/design-system/review-picture';
import type { DocumentSheet } from '#source/client/family/family-types';
import type { PicturePlace, TextRange } from '#source/client/proposals/proposal-reading';
import type { Proposal } from '#source/client/proposals/read-proposal';
import { clamp } from '#source/client/motion/easing';
import { PictureView } from '#source/client/proposals/picture-view';
import { placeOf } from '#source/client/proposals/proposal-reading';

const DECIMAL_COUNT = 2;
const HALF_SHARE = 0.5;
const PERCENT = 100;
const SHOWN_TO_PHRASE_RATIO = 1.12;
const SMALLEST_SHOWN_SHARE = 0.45;
const stillPage = { translate: '', width: '' };

export function picturePages(
  proposal: Proposal,
  active: TextRange,
  view: PictureView,
): ReadonlyArray<ReviewPage> {
  const { document, pictures } = proposal;
  const place = pictureTo(proposal, active);
  const isPhrase = view === PictureView.PHRASE;
  return document.sheets.flatMap((sheet, index) => {
    const isMarked = index === place.sheet;
    const move = isMarked && isPhrase ? phraseMove(sheet, place) : stillPage;
    const page = {
      address: pictures[index]?.address ?? '',
      frame: isMarked ? frameOf(sheet, place) : null,
      look: { 'aspect-ratio': `${String(sheet.width)}/${String(sheet.height)}`, ...move },
    };
    return isMarked || !isPhrase ? [page] : [];
  });
}

function frameOf({ height, width }: DocumentSheet, { box }: PicturePlace): ReviewPage['frame'] {
  const [left, top, right, bottom] = box;
  return {
    height: share(bottom - top, height),
    left: share(left, width),
    top: share(top, height),
    width: share(right - left, width),
  };
}

function phraseMove({ height, width }: DocumentSheet, { box }: PicturePlace): typeof stillPage {
  const [left, top, right, bottom] = box;
  const shownWidth = clamp(
    (right - left) * SHOWN_TO_PHRASE_RATIO,
    width * SMALLEST_SHOWN_SHARE,
    width,
  );
  const half = shownWidth * HALF_SHARE;
  const middle = clamp((left + right) * HALF_SHARE, half, width - half);
  return {
    translate: `-${share(middle, width)} -${share((top + bottom) * HALF_SHARE, height)}`,
    width: share(width, shownWidth),
  };
}

function pictureTo({ document, reading }: Proposal, range: TextRange): PicturePlace {
  const [first] = document.sheets;
  return placeOf(reading, range) ?? { box: first?.page ?? [0, 0, 1, 1], sheet: 0 };
}

function share(part: number, whole: number): string {
  return `${((part / whole) * PERCENT).toFixed(DECIMAL_COUNT)}%`;
}
