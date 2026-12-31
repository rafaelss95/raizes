import { controlsCopy } from '#source/client/texts/controls-texts';

export function selectElements(select: HTMLSelectElement, isSearchable: boolean): SelectElements {
  const label = select.getAttribute('aria-labelledby');
  const button = selectButton(select.dataset.element ?? select.id, label);
  const list = selectList(label);
  const popup = document.createElement('div');
  popup.className = 'select-popup';
  popup.dataset.part = 'select-popup';
  popup.hidden = true;
  const search = isSearchable ? searchField() : null;
  popup.append(...(search == null ? [list] : [search, list]));
  select.classList.add('native-select');
  select.setAttribute('aria-hidden', 'true');
  select.setAttribute('tabindex', '-1');
  select.after(button.element, popup);
  return { button: button.element, list, popup, search, text: button.text };
}

function searchField(): HTMLInputElement {
  const search = document.createElement('input');
  search.className = 'select-search';
  search.placeholder = controlsCopy.personSearch;
  search.type = 'search';
  search.setAttribute('aria-label', controlsCopy.personSearchInList);
  search.setAttribute('autocomplete', 'off');
  return search;
}

function selectButton(selectName: string, label: string | null): SelectButton {
  const element = document.createElement('button');
  element.className = 'select-button';
  element.dataset.element = `${selectName}-button`;
  element.id = `${selectName}-button`;
  element.type = 'button';
  element.setAttribute('aria-expanded', 'false');
  element.setAttribute('aria-haspopup', 'listbox');
  if (label != null) {
    element.setAttribute('aria-labelledby', `${label} ${element.id}`);
  }
  const chevron = document.createElement('span');
  chevron.className = 'select-chevron';
  chevron.setAttribute('aria-hidden', 'true');
  const text = document.createElement('span');
  text.className = 'select-text';
  element.append(text, chevron);
  return { element, text };
}

function selectList(label: string | null): HTMLElement {
  const list = document.createElement('div');
  list.className = 'select-list';
  list.setAttribute('role', 'listbox');
  if (label != null) {
    list.setAttribute('aria-labelledby', label);
  }
  return list;
}

type SelectButton = { element: HTMLButtonElement; text: HTMLElement };

export type SelectElements = {
  button: HTMLButtonElement;
  list: HTMLElement;
  popup: HTMLElement;
  search: HTMLInputElement | null;
  text: HTMLElement;
};
