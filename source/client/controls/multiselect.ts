import { pageAction } from '#source/client/app/page-actions';
import { Countdown } from '#source/client/controls/countdown';
import { closestElement, isHidden, isInside } from '#source/client/controls/elements';
import { changeFilter } from '#source/client/controls/filter-changes';
import { floatPopup, returnPopup } from '#source/client/controls/floating-popup';
import { elementOf } from '#source/client/page/dom';

const CLOSE_DELAY_IN_MILLISECONDS = 200;

export class Multiselect {
  readonly #choices: Choices;
  readonly #closing = new Countdown();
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
    list.classList.remove('open');
    this.#closing.restart(() => {
      list.hidden = true;
      returnPopup(list);
    }, CLOSE_DELAY_IN_MILLISECONDS);
    this.#button().setAttribute('aria-expanded', 'false');
  }

  start(): void {
    const button = this.#button();
    const list = this.#list();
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
      this.#toggle(closestElement(event, '.multiselect-option'));
    });
    list.addEventListener('keydown', (event) => {
      this.#moveInList(event);
    });
    this.#listenOutside(button, list);
  }

  sync(): void {
    elementOf(`${this.#name}-text`, HTMLElement).textContent = this.#choices.text();
    const chosen = this.#choices.chosen();
    for (const option of this.#options()) {
      option.setAttribute('aria-selected', String(chosen.includes(option.dataset.option ?? '')));
    }
  }

  #button(): HTMLButtonElement {
    return elementOf(`${this.#name}-button`, HTMLButtonElement);
  }

  #list(): HTMLElement {
    return elementOf(`${this.#name}-list`, HTMLElement);
  }

  #listenOutside(button: HTMLElement, list: HTMLElement): void {
    const field = elementOf(`${this.#name}-field`, HTMLElement);
    document.addEventListener('pointerdown', (event) => {
      if (!isInside(field, event) && !isInside(list, event)) {
        this.close();
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !isHidden(list)) {
        this.close();
        button.focus();
      }
    });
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
    this.#closing.stop();
    pageAction('closeSelects')();
    this.#closing.stop();
    list.hidden = false;
    floatPopup(list, button);
    requestAnimationFrame(() => {
      list.classList.add('open');
    });
    button.setAttribute('aria-expanded', 'true');
  }

  #options(): ReadonlyArray<HTMLElement> {
    return [...this.#list().querySelectorAll<HTMLElement>('.multiselect-option')];
  }

  #toggle(option: HTMLElement | null): void {
    const toggled = option?.dataset.option;
    if (toggled == null) {
      return;
    }
    changeFilter(() => {
      const { all, choose, chosen } = this.#choices;
      choose(choicesAfterToggle(all(), chosen(), toggled));
    });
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

export type Choices = {
  all: () => ReadonlyArray<string>;
  choose: (choices: ReadonlyArray<string>) => void;
  chosen: () => ReadonlyArray<string>;
  text: () => string;
};
