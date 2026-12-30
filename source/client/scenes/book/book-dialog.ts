import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { firstName, normalizedText } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import { BookFilm } from '#source/client/scenes/book-film/book-film';
import { filmNames } from '#source/client/scenes/book-film/film-names';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookFileName, bookTexts, bookTitleLines } from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';

enum BookStage {
  CHOICES = 'choices',
  READY = 'ready',
  WRITING = 'writing',
}

const FRAME_IN_MILLISECONDS = 16;
const PDF_TYPE = 'application/pdf';
const sheet = { element: 'book-modal', name: WindowName.BOOK };
const SPACE_PATTERN = /\s+/gu;
const choices = [
  { hint: bookTexts.treeHint, label: bookTexts.tree, part: BookPart.TREE },
  { hint: bookTexts.peopleHint, label: bookTexts.people, part: BookPart.PEOPLE },
  { hint: bookTexts.documentsHint, label: bookTexts.documents, part: BookPart.DOCUMENTS },
  { hint: '', label: bookTexts.index, part: BookPart.INDEX },
];
const state: BookState = { address: '', film: null, isBusy: false };

function openBook(): void {
  if (!state.isBusy) {
    elementOf('book-choices', HTMLElement).innerHTML = choicesHtml();
    forgetBook();
  }
  showSheet(sheet);
}

export function startBook(): void {
  registerPageActions({ openBook });
  startSheet(sheet, openBook);
  elementOf('book-create', HTMLElement).addEventListener('click', () => {
    createBook().catch(ignoreFailure);
  });
  elementOf('book-choices', HTMLElement).addEventListener('change', () => {
    showNote('', false);
  });
}

function choicesHtml(): string {
  const labels = choices.map(({ hint, label, part }) => {
    const hintHtml = hint.length === 0 ? '' : `<small>${hint}</small>`;
    return `<label class="book-choice"><span>${label}${hintHtml}</span><input type="checkbox" checked value="${part}"/></label>`;
  });
  return `${labels.join('')}<p aria-live="polite" class="book-note" data-element="book-note"></p>`;
}

function chosenParts(): ReadonlySet<BookPart> {
  const boxes = elementOf('book-choices', HTMLElement).querySelectorAll<HTMLInputElement>('input');
  const chosen = new Set([...boxes].flatMap(({ checked, value }) => (checked ? [value] : [])));
  return new Set(Object.values(BookPart).filter((part) => chosen.has(part)));
}

async function createBook(): Promise<void> {
  const parts = chosenParts();
  if (parts.size === 0) {
    showNote(bookTexts.chooseSomething, true);
    return;
  }
  setBusy(true);
  showStage(BookStage.WRITING);
  showProgress(0, bookTexts.preparing);
  state.film = new BookFilm(elementOf('book-film', HTMLCanvasElement), {
    names: filmNames(viewState.rootId),
    titleLines: bookTitleLines(firstName(viewState.rootId)),
  });
  try {
    const { createdBook } = await import('#source/client/scenes/book/book-pages');
    const name = normalizedText(firstName(viewState.rootId)).replaceAll(SPACE_PATTERN, '-');
    const bytes = await createdBook(parts, showStep);
    showBook(new File([new Uint8Array(bytes)], bookFileName(name), { type: PDF_TYPE }));
  } catch {
    forgetBook();
    showNote(bookTexts.failure, true);
  } finally {
    setBusy(false);
  }
}

function forgetBook(): void {
  state.film?.stop();
  state.film = null;
  URL.revokeObjectURL(state.address);
  state.address = '';
  elementOf('book-create', HTMLElement).hidden = false;
  elementOf('book-save', HTMLElement).hidden = true;
  showStage(BookStage.CHOICES);
  showProgress(0, '');
}

function setBusy(isBusy: boolean): void {
  state.isBusy = isBusy;
  const button = elementOf('book-create', HTMLButtonElement);
  button.disabled = isBusy;
  button.textContent = isBusy ? bookTexts.creating : pageCopy.createBook;
}

function showBook(file: File): void {
  const saveLink = elementOf('book-save', HTMLAnchorElement);
  state.address = URL.createObjectURL(file);
  saveLink.href = state.address;
  saveLink.download = file.name;
  saveLink.hidden = false;
  elementOf('book-create', HTMLElement).hidden = true;
  showStage(BookStage.READY);
  showProgress(1, bookTexts.ready);
}

function showNote(text: string, isError: boolean): void {
  const note = elementOf('book-note', HTMLElement);
  note.textContent = text;
  note.dataset.error = String(isError);
}

function showProgress(share: number, text: string): void {
  state.film?.tell(share);
  elementOf('book-progress', HTMLElement).style.transform = `scaleX(${String(share)})`;
  elementOf('book-status', HTMLElement).textContent = text;
}

function showStep(share: number, text: string): Promise<void> {
  showProgress(share, text);
  return new Promise((resolve) => {
    setTimeout(resolve, FRAME_IN_MILLISECONDS);
  });
}

function showStage(stage: BookStage): void {
  elementOf(sheet.element, HTMLElement).dataset.stage = stage;
}

type BookState = { address: string; film: BookFilm | null; isBusy: boolean };
