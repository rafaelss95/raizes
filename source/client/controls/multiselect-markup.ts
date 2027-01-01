import { escapedHtml } from '#source/client/page/dom';
import { controlsCopy } from '#source/client/texts/controls-texts';

export function multiselectHtml({ hasSearch, label, name, options }: MultiselectLook): string {
  const list = hasSearch
    ? `<input aria-label="${controlsCopy.optionSearch}" autocomplete="off" class="select-search" data-element="${name}-search" placeholder="${controlsCopy.optionSearch}" type="search"><div class="select-list">${optionsHtml(options)}<p class="select-empty" hidden>${controlsCopy.nothingFound}</p></div>`
    : optionsHtml(options);
  return `<div class="filter-field multiselect"><span class="filter-label" id="${name}-label">${label}</span><button aria-expanded="false" aria-haspopup="listbox" aria-labelledby="${name}-label ${name}-button" class="multiselect-button" data-element="${name}-button" id="${name}-button" type="button"><span data-element="${name}-text"></span><span aria-hidden="true" class="select-chevron"></span></button><div aria-labelledby="${name}-label" aria-multiselectable="true" class="multiselect-list" data-element="${name}-list" hidden role="listbox">${list}</div></div>`;
}

export function optionsHtml(options: ReadonlyArray<ListedOption>): string {
  return options.map((option) => optionHtml(option)).join('');
}

function optionHtml({ count, otherNames = [], text, value }: ListedOption): string {
  const searched = escapedHtml([text, otherNames].flat().join(' '));
  const countHtml = count == null ? '' : ` <small class="option-count">${String(count)}</small>`;
  return `<div aria-selected="true" class="multiselect-option" data-option="${escapedHtml(value)}" data-text="${searched}" role="option" tabindex="-1"><span class="option-text">${escapedHtml(text)}${countHtml}</span><button class="multiselect-only" data-part="only" tabindex="-1" type="button">${controlsCopy.onlyThis}</button><span aria-hidden="true" class="multiselect-check">✓</span></div>`;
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
