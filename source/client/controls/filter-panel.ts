import '#source/client/design-system/filter-group.css';
import type { FilterChoices } from '#source/client/controls/filter-choices';
import type { Choices } from '#source/client/controls/multiselect';
import type { ListedOption } from '#source/client/controls/multiselect-markup';
import { closeOpenMultiselect, Multiselect } from '#source/client/controls/multiselect';
import { foundOptions, multiselectHtml } from '#source/client/controls/multiselect-markup';
import { elementOf } from '#source/client/page/dom';
import { activeFiltersText, chosenText, controlsCopy } from '#source/client/texts/controls-texts';
import { GrowingList } from '#source/client/windows/growing-list';

const OPEN_FIELD_COUNT = 2;
const collator = new Intl.Collator('pt-BR');

export class FilterPanel {
  readonly #element: string;
  readonly #fields: () => ReadonlyArray<FilterField>;
  readonly #openFieldCount: number;
  #shown: ReadonlyArray<ShownField> = [];

  constructor(
    element: string,
    fields: () => ReadonlyArray<FilterField>,
    openFieldCount = OPEN_FIELD_COUNT,
  ) {
    this.#element = element;
    this.#fields = fields;
    this.#openFieldCount = openFieldCount;
  }

  draw(): void {
    closeOpenMultiselect();
    const fields = this.#fields()
      .filter(({ options }) => options.length > 1)
      .toSorted((one, other) => collator.compare(one.label, other.label));
    this.#shown = fields.map((field) => ({ field, select: selectOf(field) }));
    elementOf(this.#element, HTMLElement).innerHTML = this.#html(fields);
    for (const { select } of this.#shown) {
      select.start();
    }
    if (this.#hasToggle()) {
      this.#toggle().addEventListener('click', () => {
        const isOpen = this.#toggle().getAttribute('aria-expanded') === 'true';
        this.#toggle().setAttribute('aria-expanded', String(!isOpen));
      });
    }
    this.sync();
  }

  sync(): void {
    for (const { field, select } of this.#shown) {
      const isFiltered = field.chosen() != null;
      elementOf(`${field.name}-button`, HTMLElement).dataset.filtered = String(isFiltered);
      select.sync();
    }
    if (this.#hasToggle()) {
      this.#showCount(this.#shown.filter(({ field }) => field.chosen() != null).length);
    }
  }

  #hasToggle(): boolean {
    return this.#shown.length > this.#openFieldCount;
  }

  #html(fields: ReadonlyArray<FilterField>): string {
    const lists = fields.map((field) => multiselectHtml(field)).join('');
    const toggle = `<button aria-expanded="false" class="button filter-toggle" data-element="${this.#element}-toggle" type="button">${controlsCopy.filters}<span class="filters-badge" data-element="${this.#element}-badge" hidden></span></button>`;
    const look = fields.length === 1 ? 'lone-filter' : 'filter-fields';
    return `${this.#hasToggle() ? toggle : ''}<div class="${look}">${lists}</div>`;
  }

  #showCount(count: number): void {
    const badge = elementOf(`${this.#element}-badge`, HTMLElement);
    badge.hidden = count === 0;
    badge.textContent = String(count);
    this.#toggle().setAttribute('aria-label', activeFiltersText(count));
  }

  #toggle(): HTMLElement {
    return elementOf(`${this.#element}-toggle`, HTMLElement);
  }
}

function optionListOf(name: string): HTMLElement {
  const list = elementOf(`${name}-list`, HTMLElement);
  return list.querySelector<HTMLElement>('.select-list') ?? list;
}

function selectOf({ choose, chosen, name, options }: FilterField): Multiselect {
  const values = options.map(({ value }) => value);
  const actions: Choices = {
    all: () => values,
    choose: (choices): void => choose(choices.length === values.length ? null : choices),
    chosen: () => chosen() ?? values,
    text: () => chosenText(options, chosen()),
  };
  const list = new GrowingList(() => optionListOf(name));
  return new Multiselect(name, actions, (searchText) =>
    list.draw(foundOptions(options, actions.chosen, searchText)),
  );
}

type FieldActions = {
  choose: (choices: FilterChoices) => void;
  chosen: () => FilterChoices;
  name: string;
};

export type FieldLook = { hasSearch: boolean; label: string; options: ReadonlyArray<ListedOption> };

export type FilterField = FieldActions & FieldLook;

type ShownField = { field: FilterField; select: Multiselect };
