import type { GlossaryUse } from '#source/client/glossary/glossary-uses';
import { closeWindow, openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement, isHidden } from '#source/client/controls/elements';
import { normalizedText } from '#source/client/family/names';
import { glossaryEntry } from '#source/client/glossary/glossary-entries';
import { glossaryListHtml, glossaryPlacesHtml } from '#source/client/glossary/glossary-markup';
import { glossaryUses } from '#source/client/glossary/glossary-uses';
import { elementOf } from '#source/client/page/dom';
import { glossaryCountText } from '#source/client/texts/glossary-texts';
import { closeSheet, showSheet, startSheet } from '#source/client/windows/sheet';

const CHOSEN_CLASS = 'chosen';
const OVER_DOCUMENT_CLASS = 'over-document';
const sheet = { element: 'glossary-modal', name: WindowName.GLOSSARY };
const shown: ShownGlossary = { uses: [] };

export function startGlossary(): void {
  const windowElement = elementOf(sheet.element, HTMLElement);
  registerPageActions({ openGlossary });
  startSheet(sheet, openGlossary);
  searchField().addEventListener('input', showWords);
  windowElement.addEventListener('click', (event) => {
    const button = closestElement(event, 'button');
    if (button != null) {
      pressButton(button);
    }
  });
}

function bodyElement(): HTMLElement {
  return elementOf('glossary-body', HTMLElement);
}

function isOverDocument(): boolean {
  return elementOf(sheet.element, HTMLElement).classList.contains(OVER_DOCUMENT_CLASS);
}

function openDocument(id: string, searchText: string): void {
  if (isOverDocument()) {
    closeSheet(sheet);
  }
  pageAction('openDocument')(id, { searchText });
}

function openGlossary(wordId = ''): void {
  const entry = glossaryEntry(wordId);
  elementOf(sheet.element, HTMLElement).classList.toggle(
    OVER_DOCUMENT_CLASS,
    openWindows().has(WindowName.DOCUMENT),
  );
  shown.uses = glossaryUses();
  searchField().value = '';
  showSheet(sheet, entry?.id);
  showWords();
  if (entry != null) {
    showWord(entry.id);
  }
}

function openPerson(id: string): void {
  closeSheet(sheet);
  closeWindow(WindowName.DOCUMENT);
  pageAction('openPerson')(id);
  pageAction('selectPerson')(id);
}

function pressButton(button: HTMLElement): void {
  const { document: documentId, person, placesOf, written = '' } = button.dataset;
  if (documentId != null) {
    openDocument(documentId, written);
  } else if (person != null) {
    openPerson(person);
  } else if (placesOf != null) {
    togglePlaces(button, placesOf);
  }
}

function searchField(): HTMLInputElement {
  return elementOf('glossary-search', HTMLInputElement);
}

function showWord(id: string): void {
  const body = bodyElement();
  const word = body.querySelector(`[data-entry="${id}"]`);
  if (word != null) {
    word.classList.add(CHOSEN_CLASS);
    word.scrollIntoView({ block: 'center' });
  }
}

function showWords(): void {
  const searched = normalizedText(searchField().value.trim());
  const uses = shown.uses.filter(({ entry: { forms, word } }) =>
    [word, ...forms].some((form) => normalizedText(form).includes(searched)),
  );
  const body = bodyElement();
  body.innerHTML = glossaryListHtml(uses);
  body.scrollTop = 0;
  elementOf('glossary-count', HTMLElement).textContent = glossaryCountText(uses.length);
}

function togglePlaces(button: HTMLElement, id: string): void {
  const use = shown.uses.find(({ entry }) => entry.id === id);
  const places = button.parentElement?.querySelector<HTMLElement>('[data-part="places"]');
  if (use == null || places == null) {
    return;
  }
  const isOpening = isHidden(places);
  places.innerHTML = isOpening ? glossaryPlacesHtml(use) : '';
  places.hidden = !isOpening;
  button.setAttribute('aria-expanded', String(isOpening));
}

type ShownGlossary = { uses: ReadonlyArray<GlossaryUse> };
