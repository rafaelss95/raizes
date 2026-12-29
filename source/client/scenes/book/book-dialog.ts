import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { ignoreFailure } from '#source/client/controls/elements';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { firstName, normalizedText } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import { BookPart } from '#source/client/scenes/book/book-types';
import { bookFileName, bookTexts } from '#source/client/texts/book-texts';

const PDF_TYPE = 'application/pdf';
const sheet = { element: 'book-modal', name: WindowName.BOOK };
const SPACE_PATTERN = /\s+/gu;
const choices = [
  { hint: bookTexts.treeHint, label: bookTexts.tree, part: BookPart.TREE },
  { hint: bookTexts.peopleHint, label: bookTexts.people, part: BookPart.PEOPLE },
  { hint: bookTexts.documentsHint, label: bookTexts.documents, part: BookPart.DOCUMENTS },
  { hint: '', label: bookTexts.index, part: BookPart.INDEX },
];
const state: BookState = { address: '', file: null, isBusy: false };

function openBook(): void {
  if (!state.isBusy) {
    forgetBook();
    elementOf('book-body', HTMLElement).innerHTML = choicesHtml();
  }
  showSheet(sheet);
}

export function startBook(): void {
  registerPageActions({ openBook });
  startSheet(sheet, openBook);
  elementOf('book-create', HTMLElement).addEventListener('click', () => {
    createBook().catch(ignoreFailure);
  });
  elementOf('book-send', HTMLElement).addEventListener('click', () => {
    sendBook().catch(() => {
      showStatus(bookTexts.shareFailure);
    });
  });
  elementOf('book-body', HTMLElement).addEventListener('change', forgetBook);
}

function canShareFile(file: File): boolean {
  return 'canShare' in navigator && navigator.canShare({ files: [file] });
}

function choicesHtml(): string {
  const labels = choices.map(({ hint, label, part }) => {
    const hintHtml = hint.length === 0 ? '' : `<small>${hint}</small>`;
    return `<label class="book-choice"><span>${label}${hintHtml}</span><input type="checkbox" checked value="${part}"/></label>`;
  });
  return `${labels.join('')}<p class="book-note">${bookTexts.privacy}</p>`;
}

function chosenParts(): ReadonlySet<BookPart> {
  const boxes = elementOf('book-body', HTMLElement).querySelectorAll<HTMLInputElement>('input');
  const chosen = new Set([...boxes].flatMap(({ checked, value }) => (checked ? [value] : [])));
  return new Set(Object.values(BookPart).filter((part) => chosen.has(part)));
}

async function createBook(): Promise<void> {
  const parts = chosenParts();
  if (parts.size === 0) {
    showStatus(bookTexts.chooseSomething);
    return;
  }
  setBusy(true);
  showStatus(bookTexts.preparing);
  try {
    const { createdBook } = await import('#source/client/scenes/book/book-pages');
    const name = normalizedText(firstName(viewState.rootId)).replaceAll(SPACE_PATTERN, '-');
    const bytes = await createdBook(parts, showStatus);
    showBook(new File([new Uint8Array(bytes)], bookFileName(name), { type: PDF_TYPE }));
  } catch {
    showStatus(bookTexts.failure);
  } finally {
    setBusy(false);
  }
}

function forgetBook(): void {
  URL.revokeObjectURL(state.address);
  Object.assign(state, { address: '', file: null });
  elementOf('book-create', HTMLElement).hidden = false;
  elementOf('book-save', HTMLElement).hidden = true;
  elementOf('book-send', HTMLElement).hidden = true;
  showStatus('');
}

async function sendBook(): Promise<void> {
  if (state.file == null) {
    return;
  }
  try {
    await navigator.share({ files: [state.file] });
  } catch (error) {
    const isGivenUp = error instanceof DOMException && error.name === 'AbortError';
    if (!isGivenUp) {
      throw error;
    }
  }
}

function setBusy(isBusy: boolean): void {
  state.isBusy = isBusy;
  const button = elementOf('book-create', HTMLButtonElement);
  button.disabled = isBusy;
  for (const box of elementOf('book-body', HTMLElement).querySelectorAll('input')) {
    box.disabled = isBusy;
  }
}

function showBook(file: File): void {
  const saveLink = elementOf('book-save', HTMLAnchorElement);
  state.file = file;
  state.address = URL.createObjectURL(file);
  saveLink.href = state.address;
  saveLink.download = file.name;
  saveLink.hidden = false;
  elementOf('book-create', HTMLElement).hidden = true;
  elementOf('book-send', HTMLElement).hidden = !canShareFile(file);
  showStatus(bookTexts.ready);
}

function showStatus(text: string): void {
  elementOf('book-status', HTMLElement).textContent = text;
}

type BookState = { address: string; file: File | null; isBusy: boolean };
