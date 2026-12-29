import { elementOf, escapedHtml, isMotionReduced } from '#source/client/page/dom';
import { growingTreeHtml, growTree } from '#source/client/scenes/book/growing-tree';

const EDGES =
  '<i class="book-edge" data-edge="near"></i><i class="book-edge" data-edge="outer"></i>';
const OPENING_IN_MILLISECONDS = 4200;
const REST_SHARE = 0.6;
const STRIP_COUNT = 6;

export function bookSceneHtml(title: string): string {
  const strips = `${'<i class="book-strip">'.repeat(STRIP_COUNT)}${'</i>'.repeat(STRIP_COUNT)}`;
  const leaf = `<div class="book-leaf" data-element="book-leaf">${strips}</div>`;
  const cover = `<div class="book-board book-cover"><svg viewBox="0 0 800 800"><use href="#brand-tree"/></svg><b>${escapedHtml(title)}</b></div>`;
  const back = `<div class="book-half" data-half="back"><i class="book-board"></i>${EDGES}<i class="book-page"></i></div>`;
  const front = `<div class="book-half" data-half="front"><i class="book-board"></i>${cover}${EDGES}<i class="book-page"></i></div>`;
  return `<div class="book-scene" aria-hidden="true"><i class="book-shadow"></i><div class="book-volume">${back}${leaf}${front}</div><div class="book-standing" data-element="book-standing">${growingTreeHtml()}</div></div><div class="book-progress"><i data-element="book-progress"></i></div>`;
}

export function growBook(share: number): void {
  growTree(elementOf('book-standing', HTMLElement), share);
  elementOf('book-progress', HTMLElement).style.transform = `scaleX(${String(share)})`;
}

export function openedBook(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, isMotionReduced() ? 0 : OPENING_IN_MILLISECONDS);
  });
}

export async function settledBook(): Promise<void> {
  const [turn] = elementOf('book-leaf', HTMLElement).getAnimations();
  const { currentIteration, progress } = turn?.effect?.getComputedTiming() ?? {};
  if (turn == null || (progress ?? 0) < REST_SHARE) {
    return;
  }
  turn.effect?.updateTiming({ iterations: (currentIteration ?? 0) + 1 });
  try {
    await turn.finished;
  } catch {
    turn.cancel();
  }
}
