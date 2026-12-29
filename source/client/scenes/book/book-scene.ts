import { elementOf, escapedHtml } from '#source/client/page/dom';
import { growingTreeHtml, growTree } from '#source/client/scenes/book/growing-tree';

export function bookSceneHtml(title: string): string {
  const tree = growingTreeHtml();
  const pages = ['first', 'second'].map((turn) => `<i class="book-leaf" data-turn="${turn}"></i>`);
  return `<div class="book-scene" aria-hidden="true"><div class="book-volume"><i class="book-back"></i>${pages.join('')}<div class="book-front"><i class="book-inside"></i><div class="book-cover">${tree}<b>${escapedHtml(title)}</b></div></div></div><div class="book-standing" data-element="book-standing">${tree}</div></div><div class="book-progress"><i data-element="book-progress"></i></div>`;
}

export function growBook(share: number): void {
  growTree(elementOf('book-standing', HTMLElement), share);
  elementOf('book-progress', HTMLElement).style.transform = `scaleX(${String(share)})`;
}
