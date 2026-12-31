import { findPerson } from '#source/client/family/family-store';
import { normalizedText } from '#source/client/family/names';
import { isPersonMatch, personRowHtml } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';

export function optionRows(
  select: HTMLSelectElement,
  searchText: string,
): ReadonlyArray<HTMLElement> {
  const query = normalizedText(searchText.trim());
  const rows = [...select.options].flatMap((option) =>
    isOptionMatch(option, query) ? [optionRow(option, option.value === select.value)] : [],
  );
  return rows.length === 0 ? [emptyRow()] : rows;
}

function emptyRow(): HTMLElement {
  const row = document.createElement('div');
  row.className = 'select-empty';
  row.dataset.part = 'select-empty';
  row.textContent = controlsCopy.nobodyFound;
  return row;
}

function isOptionMatch({ text, value }: HTMLOptionElement, query: string): boolean {
  if (query.length === 0) {
    return true;
  }
  return findPerson(value) == null
    ? normalizedText(text).includes(query)
    : isPersonMatch(value, query);
}

function optionRow({ text, value }: HTMLOptionElement, isSelected: boolean): HTMLElement {
  const row = document.createElement('div');
  row.className = 'select-option';
  row.dataset.part = 'select-option';
  row.dataset.value = value;
  row.setAttribute('aria-selected', String(isSelected));
  row.setAttribute('role', 'option');
  row.innerHTML =
    findPerson(value) == null
      ? `<span>${escapedHtml(text)}</span><span class="multiselect-check" aria-hidden="true">✓</span>`
      : personRowHtml(value);
  return row;
}
