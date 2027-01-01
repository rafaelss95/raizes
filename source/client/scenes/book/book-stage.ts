import { elementOf } from '#source/client/page/dom';
import { hidePhrases } from '#source/client/scenes/book/book-phrases';

export enum BookStage {
  CHOICES = 'choices',
  GATHERING = 'gathering',
  READY = 'ready',
  WRITING = 'writing',
}

export const BOOK_ELEMENT = 'book-modal';

export function showButtons(shown: ReadonlyArray<string>): void {
  for (const name of ['book-again', 'book-create', 'book-save']) {
    elementOf(name, HTMLElement).hidden = !shown.includes(name);
  }
}

export function showNote(text: string, isError: boolean): void {
  const note = elementOf('book-note', HTMLElement);
  note.textContent = text;
  note.dataset.error = String(isError);
}

export function showProgressBar(share: number): void {
  const bar = elementOf('book-progress', HTMLElement);
  bar.style.transform = `scaleX(${String(share)})`;
  bar.setAttribute('aria-valuenow', String(Math.round(share * 100)));
}

export function showStage(stage: BookStage): void {
  elementOf(BOOK_ELEMENT, HTMLElement).dataset.stage = stage;
}

export function showStatus(text: string): void {
  hidePhrases();
  elementOf('book-status', HTMLElement).textContent = text;
}
