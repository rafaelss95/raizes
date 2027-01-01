import type { ItemGroup } from '#source/client/scenes/book/book-items';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import type { ChosenCount } from '#source/client/texts/book-picker-texts';
import { viewState } from '#source/client/app/view-state';
import { closestElement } from '#source/client/controls/elements';
import { coverSiblings } from '#source/client/dialogs/covered-siblings';
import { elementOf } from '#source/client/page/dom';
import { showTotal } from '#source/client/scenes/book/book-choices';
import { documentPageCount } from '#source/client/scenes/book/book-counts';
import {
  bookItems,
  groupedItems,
  isItemMatch,
  ItemGrouping,
  ItemShortcut,
  shortcutIds,
  shortcutsOf,
} from '#source/client/scenes/book/book-items';
import {
  groupsHtml,
  pickerHtml,
  shortcutHint,
} from '#source/client/scenes/book/book-picker-markup';
import { chooseItems, chosenIds, chosenShortcut } from '#source/client/scenes/book/book-selection';
import { BookPart } from '#source/client/scenes/book/book-types';
import {
  chosenDocumentsText,
  chosenPeopleText,
  ownChoiceText,
} from '#source/client/texts/book-picker-texts';
import { pageCountText } from '#source/client/texts/book-texts';
import { viewCopy } from '#source/client/texts/view-texts';

const countTexts = {
  [BookPart.DOCUMENTS]: chosenDocumentsText,
  [BookPart.PEOPLE]: chosenPeopleText,
} satisfies Record<PickedPart, (count: ChosenCount) => string>;
const state: PickerState = {
  grouping: ItemGrouping.GENERATION,
  groups: [],
  listeners: { onChange: () => {}, onClose: () => {} },
  openKeys: new Set(),
  part: null,
};

export function closeBookPicker(): void {
  const { part } = state;
  if (part == null) {
    return;
  }
  state.part = null;
  const picker = pickerElement();
  picker.hidden = true;
  coverSiblings(picker, false);
  document.querySelector<HTMLElement>(`[data-pick="${part}"]`)?.focus({ preventScroll: true });
}

export function openBookPicker(part: PickedPart): void {
  if (state.part === part) {
    return;
  }
  Object.assign(state, { grouping: ItemGrouping.GENERATION, openKeys: new Set(), part });
  const picker = pickerElement();
  picker.innerHTML = pickerHtml(part);
  picker.hidden = false;
  coverSiblings(picker, true);
  drawGroups();
  showTotal();
  elementOf('book-picker-back', HTMLElement).focus({ preventScroll: true });
}

export function showPickedPages(): void {
  if (state.part != null) {
    drawGroups();
    showTotal();
  }
}

export function startBookPicker(listeners: PickerListeners): void {
  Object.assign(state, { listeners, part: null });
  const picker = pickerElement();
  picker.addEventListener('click', pressPicker);
  picker.addEventListener('change', changeBox);
  picker.addEventListener('input', (event) => {
    if (closestElement(event, '[data-element="book-picker-search"]') != null) {
      drawGroups();
      listElement().scrollTop = 0;
    }
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && state.part != null) {
        event.preventDefault();
        event.stopPropagation();
        leavePicker();
      }
    },
    { capture: true },
  );
}

function changeBox(event: Event): void {
  const { part } = state;
  const box = closestElement(event, 'input');
  if (part == null || box == null) {
    return;
  }
  const turned = turnedIds(box);
  const ids = new Set(chosenIds(part));
  const isWhole = turned.every((id) => ids.has(id));
  for (const id of turned) {
    if (isWhole) {
      ids.delete(id);
    } else {
      ids.add(id);
    }
  }
  changeItems(part, ids);
}

function changeItems(part: PickedPart, ids: ReadonlySet<string>): void {
  chooseItems(part, ids);
  showPicked(part);
  showTotal();
  state.listeners.onChange();
}

function countText(part: PickedPart, ids: ReadonlyArray<string>): string {
  const chosenHere = chosenIds(part);
  const chosen = ids.filter((id) => chosenHere.has(id));
  const count = { chosen: chosen.length, pageCount: documentPageCount(chosen), total: ids.length };
  return countTexts[part](count);
}

function drawGroups(): void {
  const { grouping, openKeys, part } = state;
  if (part == null) {
    return;
  }
  const query = elementOf('book-picker-search', HTMLInputElement).value.trim();
  const { rootId } = viewState;
  const items = bookItems(part, rootId).filter((item) => isItemMatch(item, query));
  state.groups = groupedItems(items, grouping, rootId);
  listElement().innerHTML = groupsHtml(
    state.groups,
    ({ key }) => query.length > 0 || openKeys.has(key),
  );
  showPicked(part);
}

function groupIds(key: string | undefined): ReadonlyArray<string> {
  const group = state.groups.find((each) => each.key === key);
  return group?.items.map(({ id }) => id) ?? [];
}

function leavePicker(): void {
  closeBookPicker();
  state.listeners.onClose();
}

function listElement(): HTMLElement {
  return elementOf('book-picker-list', HTMLElement);
}

function pickerElement(): HTMLElement {
  return elementOf('book-picker', HTMLElement);
}

function pressPicker(event: Event): void {
  const { part } = state;
  const button = closestElement(event, 'button');
  if (part == null || button == null) {
    return;
  }
  const { element, grouping, openGroup, shortcut } = button.dataset;
  const wantedGrouping = Object.values(ItemGrouping).find((each) => each === grouping);
  const wantedShortcut = Object.values(ItemShortcut).find((each) => each === shortcut);
  if (element === 'book-picker-back' || element === 'book-picker-done') {
    leavePicker();
  } else if (wantedShortcut != null) {
    changeItems(part, shortcutIds(part, wantedShortcut, viewState.rootId));
  } else if (wantedGrouping != null) {
    Object.assign(state, { grouping: wantedGrouping, openKeys: new Set() });
    drawGroups();
    listElement().scrollTop = 0;
  } else if (openGroup != null) {
    turnGroup(button);
  }
}

function showPicked(part: PickedPart): void {
  const chosen = chosenIds(part);
  const current = chosenShortcut(part);
  showShortcuts(part, current);
  for (const button of pickerElement().querySelectorAll<HTMLElement>('[data-grouping]')) {
    button.setAttribute('aria-pressed', String(button.dataset.grouping === state.grouping));
  }
  const everyItemIds = bookItems(part, viewState.rootId).map(({ id }) => id);
  elementOf('book-picker-hint', HTMLElement).textContent =
    current == null ? ownChoiceText(countText(part, everyItemIds)) : shortcutHint(part, current);
  for (const section of listElement().querySelectorAll<HTMLElement>('[data-group]')) {
    showPickedGroup(section, part, groupIds(section.dataset.group));
  }
  for (const box of listElement().querySelectorAll<HTMLInputElement>('[data-item]')) {
    box.checked = chosen.has(box.dataset.item ?? '');
  }
}

function showPickedGroup(section: HTMLElement, part: PickedPart, ids: ReadonlyArray<string>): void {
  const chosen = chosenIds(part);
  const { length } = ids.filter((id) => chosen.has(id));
  const box = section.querySelector<HTMLInputElement>('[data-group-box]');
  const count = section.querySelector('[data-group-count]');
  if (box != null && count != null) {
    box.checked = length === ids.length;
    box.indeterminate = length > 0 && length < ids.length;
    count.textContent = countText(part, ids);
  }
}

function showShortcuts(part: PickedPart, current: ItemShortcut | null): void {
  const isCountingPages = part === BookPart.DOCUMENTS;
  for (const shortcut of shortcutsOf[part]) {
    const ids = shortcutIds(part, shortcut, viewState.rootId);
    const card = pickerElement().querySelector<HTMLElement>(`[data-shortcut="${shortcut}"]`);
    card?.setAttribute('aria-pressed', String(shortcut === current));
    card?.toggleAttribute('disabled', ids.size === 0);
    const count = pickerElement().querySelector(`[data-shortcut-count="${shortcut}"]`);
    if (count != null) {
      count.textContent = isCountingPages
        ? pageCountText(documentPageCount(ids))
        : viewCopy.peopleCount(ids.size);
    }
  }
}

function turnedIds(box: HTMLElement): ReadonlyArray<string> {
  const { item } = box.dataset;
  const key = box.closest<HTMLElement>('[data-group]')?.dataset.group;
  return item == null ? groupIds(key) : [item];
}

function turnGroup(button: HTMLElement): void {
  const { openKeys } = state;
  const key = button.closest<HTMLElement>('[data-group]')?.dataset.group ?? '';
  if (!openKeys.delete(key)) {
    openKeys.add(key);
  }
  drawGroups();
  const places = [...listElement().querySelectorAll<HTMLElement>('[data-group]')];
  places
    .find(({ dataset }) => dataset.group === key)
    ?.querySelector<HTMLElement>('[data-open-group]')
    ?.focus({ preventScroll: true });
}

type PickerListeners = { onChange: () => void; onClose: () => void };

type PickerState = {
  grouping: ItemGrouping;
  groups: ReadonlyArray<ItemGroup>;
  listeners: PickerListeners;
  openKeys: Set<string>;
  part: PickedPart | null;
};
