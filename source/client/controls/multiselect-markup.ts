import type { ListSection } from '#source/client/windows/growing-list';
import { normalizedText } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { plainSection } from '#source/client/windows/growing-list';

export function multiselectHtml({ hasSearch, label, name, options }: MultiselectLook): string {
  const list = hasSearch
    ? `<input aria-label="${controlsCopy.optionSearch}" autocomplete="off" class="select-search" data-element="${name}-search" placeholder="${controlsCopy.optionSearch}" type="search"><div class="select-list"></div>`
    : optionsHtml(options);
  return `<div class="filter-field multiselect"><span class="filter-label" id="${name}-label">${label}</span><button aria-expanded="false" aria-haspopup="listbox" aria-labelledby="${name}-label ${name}-button" class="multiselect-button" data-element="${name}-button" id="${name}-button" type="button"><span data-element="${name}-text"></span><span aria-hidden="true" class="select-chevron"></span></button><div aria-labelledby="${name}-label" aria-multiselectable="true" class="multiselect-list" data-element="${name}-list" hidden role="listbox">${list}</div></div>`;
}

export function foundOptions(
  options: ReadonlyArray<ListedOption>,
  chosenValues: () => ReadonlyArray<string>,
  searchText: string,
): ReadonlyArray<ListSection> {
  const wanted = normalizedText(searchText);
  const rowOf = (option: ListedOption) => (): string => {
    const chosen = chosenValues();
    const isChosen = chosen.includes(option.value);
    return optionHtml(option, { isChosen, isSole: isChosen && chosen.length === 1 });
  };
  const rows = options.flatMap((option) => {
    const { otherNames = [], text } = option;
    const names = normalizedText([text, otherNames].flat().join(' '));
    return names.includes(wanted) ? [rowOf(option)] : [];
  });
  return [
    rows.length === 0
      ? plainSection(`<p class="select-empty">${controlsCopy.nothingFound}</p>`)
      : { closing: '</div>', opening: '<div data-rows>', rows },
  ];
}

export function optionsHtml(options: ReadonlyArray<ListedOption>): string {
  return options.map((option) => optionHtml(option, { isChosen: true, isSole: false })).join('');
}

function optionHtml(
  { count, text, value }: ListedOption,
  { isChosen, isSole }: OptionState,
): string {
  const countHtml = count == null ? '' : ` <small class="option-count">${String(count)}</small>`;
  return `<div aria-selected="${String(isChosen)}" class="multiselect-option" data-option="${escapedHtml(value)}" data-sole="${String(isSole)}" role="option" tabindex="-1"><span class="option-text">${escapedHtml(text)}${countHtml}</span><button class="multiselect-only" data-part="only" tabindex="-1" type="button">${controlsCopy.onlyThis}</button><span aria-hidden="true" class="multiselect-check">✓</span></div>`;
}

export type ListedOption = {
  count?: number;
  otherNames?: ReadonlyArray<string>;
  text: string;
  value: string;
};

type MultiselectLook = {
  hasSearch: boolean;
  label: string;
  name: string;
  options: ReadonlyArray<ListedOption>;
};

type OptionState = { isChosen: boolean; isSole: boolean };
