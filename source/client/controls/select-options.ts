import type { ListSection } from '#source/client/windows/growing-list';
import { findPerson } from '#source/client/family/family-store';
import { normalizedText } from '#source/client/family/names';
import { isPersonMatch, personRowHtml } from '#source/client/family/people-list';
import { escapedHtml } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { plainSection } from '#source/client/windows/growing-list';

export function optionList(
  select: HTMLSelectElement,
  searchText: string,
): ReadonlyArray<ListSection> {
  const query = normalizedText(searchText.trim());
  const rows = [...select.options].flatMap((option) =>
    isOptionMatch(option, query)
      ? [(): string => optionHtml(option, option.value === select.value)]
      : [],
  );
  return [
    rows.length === 0
      ? plainSection(
          `<div class="select-empty" data-part="select-empty">${controlsCopy.nobodyFound}</div>`,
        )
      : { closing: '</div>', opening: '<div data-rows>', rows },
  ];
}

function isOptionMatch({ text, value }: HTMLOptionElement, query: string): boolean {
  if (query.length === 0) {
    return true;
  }
  return findPerson(value) == null
    ? normalizedText(text).includes(query)
    : isPersonMatch(value, query);
}

function optionHtml({ text, value }: HTMLOptionElement, isSelected: boolean): string {
  const content =
    findPerson(value) == null
      ? `<span>${escapedHtml(text)}</span><span class="multiselect-check" aria-hidden="true">✓</span>`
      : personRowHtml(value);
  return `<div aria-selected="${String(isSelected)}" class="select-option" data-part="select-option" data-value="${escapedHtml(value)}" role="option">${content}</div>`;
}
