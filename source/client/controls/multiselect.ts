import { pageAction } from '#source/client/app/page-actions';
import { Countdown } from '#source/client/controls/countdown';
import { closestElement, isHidden, isInside } from '#source/client/controls/elements';
import { floatPopup, returnPopup } from '#source/client/controls/floating-popup';
import { normalizedText } from '#source/client/family/names';
import { elementOf } from '#source/client/page/dom';
import { MissingElementError } from '#source/errors/missing-element-error';

const CLOSE_DELAY_IN_MILLISECONDS = 200;
const opened: OpenedMultiselect = { select: null };

export class Multiselect {
  readonly #choices: Choices;
  readonly #closing = new Countdown();
  #elements: MultiselectElements | null = null;
  readonly #name: string;

  constructor(name: string, choices: Choices) {
    this.#choices = choices;
    this.#name = name;
  }

  close(): void {
    const list = this.#list();
    if (isHidden(list)) {
      return;
    }
    opened.select = opened.select === this ? null : opened.select;
    list.classList.remove('open');
    this.#closing.restart(() => {
      list.hidden = true;
      returnPopup(list);
    }, CLOSE_DELAY_IN_MILLISECONDS);
    this.#button().setAttribute('aria-expanded', 'false');
  }

  closeWithKey(): void {
    this.close();
    this.#button().focus();
  }

  holds(event: Event): boolean {
    return isInside(this.#button(), event) || isInside(this.#list(), event);
  }

  start(): void {
    this.#elements = {
      button: elementOf(`${this.#name}-button`, HTMLButtonElement),
      list: elementOf(`${this.#name}-list`, HTMLElement),
    };
    const { button, list } = this.#elements;
    button.addEventListener('click', () => {
      if (isHidden(list)) {
        this.#open();
      } else {
        this.close();
      }
    });
    button.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        this.#open();
        this.#options().at(0)?.focus();
      }
    });
    list.addEventListener('click', (event) => {
      const option = closestElement(event, '.multiselect-option');
      if (closestElement(event, '.multiselect-only') == null) {
        this.#toggle(option);
      } else {
        this.#chooseOnly(option);
      }
    });
    this.#search()?.addEventListener('input', () => {
      this.#showFound();
    });
    list.addEventListener('keydown', (event) => {
      this.#moveInList(event);
    });
  }

  sync(): void {
    elementOf(`${this.#name}-text`, HTMLElement).textContent = this.#choices.text();
    const chosen = new Set(this.#choices.chosen());
    for (const option of this.#allOptions()) {
      const isChosen = chosen.has(option.dataset.option ?? '');
      option.setAttribute('aria-selected', String(isChosen));
      option.dataset.sole = String(isChosen && chosen.size === 1);
    }
  }

  #allOptions(): ReadonlyArray<HTMLElement> {
    return [...this.#list().querySelectorAll<HTMLElement>('.multiselect-option')];
  }

  #button(): HTMLButtonElement {
    return this.#shown().button;
  }

  #clearSearch(): void {
    const search = this.#search();
    if (search != null) {
      search.value = '';
      this.#showFound();
    }
  }

  #chooseOnly(option: HTMLElement | null): void {
    const only = option?.dataset.option;
    if (only != null) {
      this.#choices.choose([only]);
    }
  }

  #list(): HTMLElement {
    return this.#shown().list;
  }

  #moveInList(event: KeyboardEvent): void {
    const options = this.#options();
    const index = options.findIndex((option) => option.matches(':focus'));
    switch (event.key) {
      case ' ':
        this.#toggleFocused(event, options[index]);
        break;
      case 'ArrowDown':
        event.preventDefault();
        options[Math.min(options.length - 1, index + 1)]?.focus();
        break;
      case 'ArrowUp':
        event.preventDefault();
        options[Math.max(0, index - 1)]?.focus();
        break;
      case 'Enter':
        this.#toggleFocused(event, options[index]);
        break;
    }
  }

  #open(): void {
    const button = this.#button();
    const list = this.#list();
    pageAction('closeSelects')();
    closeOpenMultiselect();
    this.#closing.stop();
    opened.select = this;
    this.#clearSearch();
    list.hidden = false;
    floatPopup(list, button);
    requestAnimationFrame(() => {
      list.classList.add('open');
    });
    button.setAttribute('aria-expanded', 'true');
  }

  #options(): ReadonlyArray<HTMLElement> {
    return this.#allOptions().filter((option) => !isHidden(option));
  }

  #search(): HTMLInputElement | null {
    return this.#list().querySelector<HTMLInputElement>('.select-search');
  }

  #shown(): MultiselectElements {
    if (this.#elements == null) {
      throw new MissingElementError(this.#name);
    }
    return this.#elements;
  }

  #showFound(): void {
    const wanted = normalizedText(this.#search()?.value.trim() ?? '');
    for (const option of this.#allOptions()) {
      option.hidden = !normalizedText(option.dataset.text ?? '').includes(wanted);
    }
    const empty = this.#list().querySelector<HTMLElement>('.select-empty');
    empty?.toggleAttribute('hidden', this.#options().length > 0);
  }

  #toggle(option: HTMLElement | null): void {
    const toggled = option?.dataset.option;
    if (toggled != null) {
      const { all, choose, chosen } = this.#choices;
      choose(choicesAfterToggle(all(), chosen(), toggled));
    }
  }

  #toggleFocused(event: KeyboardEvent, option?: HTMLElement): void {
    if (option != null) {
      event.preventDefault();
      this.#toggle(option);
    }
  }
}

export function choicesAfterToggle(
  all: ReadonlyArray<string>,
  chosen: ReadonlyArray<string>,
  toggled: string,
): ReadonlyArray<string> {
  const remaining = chosen.filter((choice) => choice !== toggled);
  if (remaining.length === chosen.length) {
    return [...chosen, toggled];
  }
  return remaining.length === 0 ? all : remaining;
}

export function closeOpenMultiselect(): void {
  opened.select?.close();
}

export function startMultiselects(): void {
  document.addEventListener('pointerdown', (event) => {
    if (opened.select?.holds(event) === false) {
      closeOpenMultiselect();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      opened.select?.closeWithKey();
    }
  });
}

export type Choices = {
  all: () => ReadonlyArray<string>;
  choose: (choices: ReadonlyArray<string>) => void;
  chosen: () => ReadonlyArray<string>;
  text: () => string;
};

type MultiselectElements = { button: HTMLButtonElement; list: HTMLElement };

type OpenedMultiselect = { select: Multiselect | null };
