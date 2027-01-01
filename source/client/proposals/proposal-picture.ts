import type { DocumentSheet } from '#source/client/family/family-types';
import type { PicturePlace, TextRange } from '#source/client/proposals/proposal-reading';
import type { Proposal } from '#source/client/proposals/read-proposal';
import { clamp } from '#source/client/motion/easing';
import { placeOf } from '#source/client/proposals/proposal-reading';
import { proposalTexts } from '#source/client/texts/proposal-texts';

export enum PictureView {
  LARGE = 'large',
  PHRASE = 'phrase',
  WHOLE = 'whole',
}

const DECIMAL_COUNT = 2;
const HALF_SHARE = 0.5;
const PERCENT = 100;
const SHOWN_TO_PHRASE_RATIO = 1.12;
const SMALLEST_SHOWN_SHARE = 0.45;

export function pictureHtml(
  { document: { sheets }, pictures }: Proposal,
  place: PicturePlace,
  view: PictureView,
): string {
  const pages = sheets.map((sheet, index) => {
    const address = pictures[index]?.address ?? '';
    const isMarked = index === place.sheet;
    const frame = isMarked ? frameHtml(sheet, place) : '';
    const style = isMarked && view === PictureView.PHRASE ? phraseStyle(sheet, place) : '';
    return isMarked || view !== PictureView.PHRASE
      ? `<div class="proposal-page"${isMarked ? ' data-marked' : ''} style="aspect-ratio:${String(sheet.width)}/${String(sheet.height)};${style}"><img alt="" class="proposal-image" src="${address}">${frame}</div>`
      : '';
  });
  return `<div aria-label="${proposalTexts.picture}" class="proposal-pages" data-view="${view}" role="group" tabindex="0">${pages.join('')}</div><div class="proposal-views">${viewButtons(view)}</div>`;
}

export function pictureViewOrNull(value: unknown): PictureView | null {
  return Object.values(PictureView).find((view) => view === value) ?? null;
}

function buttonHtml(view: PictureView, text: string): string {
  return `<button class="proposal-view" data-picture-view="${view}" type="button">${text}</button>`;
}

export function pictureTo({ document, reading }: Proposal, range: TextRange): PicturePlace {
  const [first] = document.sheets;
  return placeOf(reading, range) ?? { box: first?.page ?? [0, 0, 1, 1], sheet: 0 };
}

function frameHtml({ height, width }: DocumentSheet, { box }: PicturePlace): string {
  const [left, top, right, bottom] = box;
  const style = [
    `left:${share(left, width)}`,
    `top:${share(top, height)}`,
    `width:${share(right - left, width)}`,
    `height:${share(bottom - top, height)}`,
  ].join(';');
  return `<i aria-hidden="true" class="proposal-frame" data-element="proposal-frame" style="${style}"></i>`;
}

function phraseStyle({ height, width }: DocumentSheet, { box }: PicturePlace): string {
  const [left, top, right, bottom] = box;
  const shownWidth = clamp(
    (right - left) * SHOWN_TO_PHRASE_RATIO,
    width * SMALLEST_SHOWN_SHARE,
    width,
  );
  const half = shownWidth * HALF_SHARE;
  const middle = clamp((left + right) * HALF_SHARE, half, width - half);
  return `width:${share(width, shownWidth)};translate:-${share(middle, width)} -${share((top + bottom) * HALF_SHARE, height)};`;
}

function share(part: number, whole: number): string {
  return `${((part / whole) * PERCENT).toFixed(DECIMAL_COUNT)}%`;
}

function viewButtons(view: PictureView): string {
  switch (view) {
    case PictureView.LARGE:
      return buttonHtml(PictureView.PHRASE, proposalTexts.phrase);
    case PictureView.PHRASE:
      return buttonHtml(PictureView.WHOLE, proposalTexts.whole);
    case PictureView.WHOLE:
      return [
        buttonHtml(PictureView.PHRASE, proposalTexts.phrase),
        buttonHtml(PictureView.LARGE, proposalTexts.larger),
      ].join('');
  }
}
