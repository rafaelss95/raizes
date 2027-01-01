import type { SelectElements } from '#source/client/controls/select-elements';
import { Countdown } from '#source/client/controls/countdown';
import { closestElement, isHidden, isInside } from '#source/client/controls/elements';
import { floatPopup, isInFloatedPopup, returnPopup } from '#source/client/controls/floating-popup';
import { hideHelpTooltip } from '#source/client/controls/help-tooltips';
import { closeOpenMultiselect } from '#source/client/controls/multiselect';
import { selectElements } from '#source/client/controls/select-elements';
import { optionList } from '#source/client/controls/select-options';
import { isMotionReduced, isPhone } from '#source/client/page/dom';
import { GrowingList } from '#source/client/windows/growing-list';

const CLOSE_DELAY_IN_MILLISECONDS = 190;
const HALF = 0.5;
const SCREEN_EDGE_IN_PIXELS = 12;
const SEARCH_FOCUS_DELAY_IN_MILLISECONDS = 30;
const menus: SelectMenu[] = [];
const startKeys = new Set(['ArrowDown', 'ArrowUp', 'Enter']);

class SelectMenu {
  readonly #closing = new Countdown();
  readonly #elements: SelectElements;
  readonly #growing = new GrowingList(() => this.#elements.list);
  readonly #select: HTMLSelectElement;
  #activeIndex = -1;

  constructor(select: HTMLSelectElement, isSearchable: boolean) {
    this.#select = select;
    this.#elements = selectElements(select, isSearchable);
    this.#listen();
    this.sync();
  }

  get isConnected(): boolean {
    return this.#select.isConnected;
  }

  close(shouldFocusButton: boolean): void {
    const { button, popup } = this.#elements;
    if (isHidden(popup)) {
      return;
    }
    popup.classList.remove('open');
    button.setAttribute('aria-expanded', 'false');
    this.#closing.restart(
      () => {
        popup.hidden = true;
        returnPopup(popup);
      },
      isMotionReduced() ? 0 : CLOSE_DELAY_IN_MILLISECONDS,
    );
    if (shouldFocusButton) {
      button.focus();
    }
  }

  holds(event: Event): boolean {
    const field = this.#select.parentElement;
    return field != null && isInside(field, event);
  }

  sync(): void {
    const { button, text } = this.#elements;
    const label = this.#select.selectedOptions.item(0)?.textContent ?? '';
    text.textContent = label;
    button.title = label;
  }

  #activate(index: number): void {
    const { list } = this.#elements;
    const options = this.#options();
    const boundedIndex = Math.max(0, Math.min(options.length - 1, index));
    const active = options[boundedIndex];
    if (active == null) {
      return;
    }
    for (const option of options) {
      option.classList.toggle('active-option', option === active);
    }
    this.#activeIndex = boundedIndex;
    const bottom = active.offsetTop + active.offsetHeight;
    if (active.offsetTop < list.scrollTop) {
      list.scrollTop = active.offsetTop;
    } else if (bottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = bottom - list.clientHeight;
    }
  }

  #answerButtonKey(event: KeyboardEvent): void {
    const hasStarted = this.#activeIndex >= 0 || !startKeys.has(event.key);
    if (this.#isOpen() && hasStarted) {
      this.#navigate(event);
    } else {
      this.#openFromKey(event);
    }
  }

  #choose(value: string): void {
    this.close(true);
    if (this.#select.value !== value) {
      this.#select.value = value;
      this.#select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    this.sync();
  }

  #chooseActive(): void {
    const chosen = this.#options()[Math.max(0, this.#activeIndex)];
    if (chosen != null) {
      this.#choose(chosen.dataset.value ?? '');
    }
  }

  #drawToSelected(): void {
    if (this.#select.value.length > 0 && this.#selected() == null) {
      this.#growing.drawEverything();
    }
  }

  #isOpen(): boolean {
    const { popup } = this.#elements;
    return !isHidden(popup) && popup.classList.contains('open');
  }

  #listen(): void {
    const { button, list, popup, search } = this.#elements;
    button.addEventListener('click', () => {
      if (this.#isOpen()) {
        this.close(false);
      } else {
        this.#open();
      }
    });
    button.addEventListener('keydown', (event) => this.#answerButtonKey(event));
    popup.addEventListener('keydown', (event) => this.#navigate(event));
    list.addEventListener('click', (event) => {
      const option = closestElement(event, '.select-option');
      if (option != null) {
        this.#choose(option.dataset.value ?? '');
      }
    });
    search?.addEventListener('input', () => this.#showOptions());
    this.#select.addEventListener('change', () => this.sync());
  }

  #navigate(event: KeyboardEvent): void {
    if (event.key === 'Tab') {
      this.close(false);
      return;
    }
    const action = this.#navigationFor(event);
    if (action != null) {
      event.preventDefault();
      action();
    }
  }

  #navigationFor(event: KeyboardEvent): (() => void) | null {
    const isSearching = event.target === this.#elements.search;
    switch (event.key) {
      case 'ArrowDown':
        return () => this.#activate(this.#activeIndex + 1);
      case 'ArrowUp':
        return () => this.#activate(this.#activeIndex - 1);
      case 'End':
        return isSearching ? null : (): void => this.#activate(this.#options().length - 1);
      case 'Enter':
        return () => this.#chooseActive();
      case 'Escape':
        return () => this.close(true);
      case 'Home':
        return isSearching ? null : (): void => this.#activate(0);
    }
    return null;
  }

  #open(): void {
    const { button, popup, search } = this.#elements;
    this.#closing.stop();
    closeOtherLists(this);
    hideHelpTooltip();
    if (search != null) {
      search.value = '';
    }
    this.#showOptions();
    popup.hidden = false;
    popup.classList.remove('right');
    floatPopup(popup, button);
    button.setAttribute('aria-expanded', 'true');
    if (popup.getBoundingClientRect().right > innerWidth - SCREEN_EDGE_IN_PIXELS) {
      popup.classList.add('right');
    }
    requestAnimationFrame(() => popup.classList.add('open'));
    this.#drawToSelected();
    this.#scrollToSelected();
    if (search != null && !isPhone()) {
      setTimeout(() => search.focus(), SEARCH_FOCUS_DELAY_IN_MILLISECONDS);
    }
  }

  #openFromKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }
    event.preventDefault();
    if (!this.#isOpen()) {
      this.#open();
    }
    this.#activate(this.#options().findIndex((option) => option.ariaSelected === 'true'));
  }

  #options(): ReadonlyArray<HTMLElement> {
    return [...this.#elements.list.querySelectorAll<HTMLElement>('.select-option')];
  }

  #scrollToSelected(): void {
    const { list } = this.#elements;
    const selected = this.#selected();
    if (selected != null) {
      const freeHeight = list.clientHeight - selected.offsetHeight;
      list.scrollTop = Math.max(0, selected.offsetTop - freeHeight * HALF);
    }
  }

  #selected(): HTMLElement | null {
    return this.#elements.list.querySelector<HTMLElement>('.select-option[aria-selected="true"]');
  }

  #showOptions(): void {
    const { search } = this.#elements;
    this.#growing.draw(optionList(this.#select, search?.value ?? ''));
    this.#activeIndex = -1;
  }
}

export function closeSelects(): void {
  for (const menu of menus) {
    menu.close(false);
  }
}

export function enhanceSelect(select: HTMLSelectElement, isSearchable: boolean): void {
  menus.splice(0, menus.length, ...menus.filter((menu) => menu.isConnected));
  menus.push(new SelectMenu(select, isSearchable));
}

export function startSelects(): void {
  document.addEventListener('pointerdown', (event) => {
    for (const menu of menus) {
      if (menu.holds(event) || isInFloatedPopup(event)) {
        continue;
      }
      menu.close(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeSelects();
    }
  });
}

export function syncSelects(): void {
  for (const menu of menus) {
    if (!menu.isConnected) {
      continue;
    }
    menu.sync();
  }
}

function closeOtherLists(opened: SelectMenu): void {
  for (const menu of menus) {
    if (menu === opened) {
      continue;
    }
    menu.close(false);
  }
  closeOpenMultiselect();
}
