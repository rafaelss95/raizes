import type { ReadingScroll } from '#source/client/scenes/documents/reading-view';
import { isMotionReduced } from '#source/client/page/dom';
import { ScrollGoal } from '#source/client/scenes/documents/reading-view';

const CLOSEST_SELECTOR = '[data-closest]';
const FOUND_SHARE = 0.3;
const HIGHEST_SHARE = 0.12;
const LOWEST_SHARE = 0.72;
const READING_SHARE = 0.4;
const SPACE_ABOVE_IN_PIXELS = 12;

export function scrollReading(scroller: HTMLElement, { goal, id }: ReadingScroll): void {
  switch (goal) {
    case ScrollGoal.END:
      scrollTo(scroller, partOf(scroller, 'document-end'), SPACE_ABOVE_IN_PIXELS);
      break;
    case ScrollGoal.FOUND:
      scrollToFound(scroller, partOf(scroller, `document-${id ?? ''}`));
      break;
    case ScrollGoal.READING_LINE:
      scrollTo(scroller, itemOf(scroller, id), scroller.clientHeight * READING_SHARE);
      break;
    case ScrollGoal.SPOKEN:
      scrollToSpoken(scroller, itemOf(scroller, id));
      break;
    case ScrollGoal.TABS:
      scrollTo(scroller, partOf(scroller, 'tabs'), SPACE_ABOVE_IN_PIXELS);
      break;
    case ScrollGoal.TOP:
      scroller.scrollTo({ top: 0 });
      break;
  }
}

function itemOf(scroller: HTMLElement, id: string | null): HTMLElement | null {
  return scroller.querySelector<HTMLElement>(`[data-item="${CSS.escape(id ?? '')}"]`);
}

function partOf(scroller: HTMLElement, part: string): HTMLElement | null {
  return scroller.querySelector<HTMLElement>(`[data-part="${CSS.escape(part)}"]`);
}

function scrollTo(scroller: HTMLElement, target: HTMLElement | null, above: number): void {
  if (target != null) {
    const behavior = isMotionReduced() ? 'auto' : 'smooth';
    scroller.scrollTo({ behavior, top: target.offsetTop - above });
  }
}

function scrollToFound(scroller: HTMLElement, text: HTMLElement | null): void {
  const target = text?.querySelector(CLOSEST_SELECTOR) ?? text;
  if (target != null) {
    const distance = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    scroller.scrollBy({ top: distance - scroller.clientHeight * FOUND_SHARE });
  }
}

function scrollToSpoken(scroller: HTMLElement, item: HTMLElement | null): void {
  const { clientHeight, scrollTop } = scroller;
  const place = ((item?.offsetTop ?? 0) - scrollTop) / clientHeight;
  if (place < HIGHEST_SHARE || place > LOWEST_SHARE) {
    scrollTo(scroller, item, clientHeight * HIGHEST_SHARE * 2);
  }
}
