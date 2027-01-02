import type { BookChoice, PickedPart } from '#source/client/scenes/book/book-types';
import { StorageKey, storeText, storedText } from '#source/client/app/browser-storage';
import { Store } from '#source/client/app/store';
import { viewState } from '#source/client/app/view-state';
import { ChosenShare } from '#source/client/design-system/chosen-share';
import {
  bookItems,
  ItemShortcut,
  shortcutIds,
  shortcutsOf,
} from '#source/client/scenes/book/book-items';
import { bookOrder, BookPart, isPicked, pickedParts } from '#source/client/scenes/book/book-types';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';

export const fixedParts: ReadonlySet<BookPart> = new Set([BookPart.TREE]);
const LEFT_OUT_FIELD = 'leftOut';
const openingOmissions = [BookPart.DOCUMENTS, BookPart.INDEX, BookPart.PEOPLE] as const;
export const bookSelection = new Store<Selection>({
  choices: new Map(),
  leftOutParts: new Set(openingOmissions),
});

export function bookChoice(): BookChoice {
  return {
    documentIds: chosenIds(BookPart.DOCUMENTS),
    parts: chosenParts(),
    personIds: chosenIds(BookPart.PEOPLE),
  };
}

export function choiceKey({ documentIds, parts, personIds }: BookChoice): string {
  return JSON.stringify([[...parts], [...documentIds], [...personIds]]);
}

export function chooseEverything(): void {
  keep({ choices: new Map(), leftOutParts: new Set() });
}

export function chooseItems(part: PickedPart, ids: ReadonlySet<string>): void {
  const { choices } = bookSelection.current();
  if (ids.size === 0) {
    keep({ choices, leftOutParts: withPart(part) });
  } else {
    keep({
      choices: new Map(choices).set(part, itemChoice(part, ids)),
      leftOutParts: withoutPart(part),
    });
  }
}

export function choosePart(part: BookPart, isInside: boolean): void {
  const { choices } = bookSelection.current();
  if (!isInside) {
    keep({ choices, leftOutParts: withPart(part) });
    return;
  }
  const isEmpty = isPicked(part) && keptIds(part).size === 0;
  keep({
    choices: isEmpty ? new Map([...choices].filter(([other]) => other !== part)) : choices,
    leftOutParts: withoutPart(part),
  });
}

export function chosenIds(part: PickedPart): ReadonlySet<string> {
  return isLeftOut(part) ? new Set() : keptIds(part);
}

export function chosenParts(): ReadonlySet<BookPart> {
  return new Set(bookOrder.filter((part) => shareOf(part) !== ChosenShare.NONE));
}

export function chosenShortcut(part: PickedPart): ItemShortcut | null {
  const ids = chosenIds(part);
  return (
    shortcutsOf[part].find((shortcut) =>
      isSameSet(ids, shortcutIds(part, shortcut, viewState.rootId)),
    ) ?? null
  );
}

export function isEverythingChosen(): boolean {
  return bookOrder.every((part) => shareOf(part) === ChosenShare.ALL);
}

export function keptIds(part: PickedPart): ReadonlySet<string> {
  const { rootId } = viewState;
  const choice = bookSelection.current().choices.get(part) ?? { shortcut: ItemShortcut.ALL };
  if ('shortcut' in choice) {
    return shortcutIds(part, choice.shortcut, rootId);
  }
  const ids = bookItems(part, rootId).map(({ id }) => id);
  return new Set(ids.filter((id) => !choice.leftOut.has(id)));
}

export function restoreSelection(): void {
  const choices = new Map<PickedPart, ItemChoice>();
  const stored = parsedJson(storedText(StorageKey.BOOK));
  const leftOut = valueAt(stored, LEFT_OUT_FIELD);
  const wanted = new Set<string>(Array.isArray(leftOut) ? textsOf(leftOut) : openingOmissions);
  for (const part of pickedParts) {
    const value = valueAt(stored, part);
    const shortcut = shortcutsOf[part].find((each) => each === value);
    if (shortcut != null) {
      choices.set(part, { shortcut });
    } else if (Array.isArray(value)) {
      choices.set(part, { leftOut: new Set(textsOf(value)) });
    }
  }
  const leftOutParts = bookOrder.filter((part) => wanted.has(part) && !fixedParts.has(part));
  bookSelection.change({ choices, leftOutParts: new Set(leftOutParts) });
}

export function shareOf(part: BookPart): ChosenShare {
  if (isLeftOut(part)) {
    return ChosenShare.NONE;
  }
  if (!isPicked(part)) {
    return ChosenShare.ALL;
  }
  const { length } = bookItems(part, viewState.rootId);
  const { size } = keptIds(part);
  if (size === length) {
    return ChosenShare.ALL;
  }
  return size === 0 ? ChosenShare.NONE : ChosenShare.SOME;
}

export function turnItems(part: PickedPart, turned: ReadonlyArray<string>): void {
  const ids = new Set(chosenIds(part));
  const isWhole = turned.every((id) => ids.has(id));
  for (const id of turned) {
    if (isWhole) {
      ids.delete(id);
    } else {
      ids.add(id);
    }
  }
  chooseItems(part, ids);
}

function isLeftOut(part: BookPart): boolean {
  return bookSelection.current().leftOutParts.has(part);
}

function isSameSet(one: ReadonlySet<string>, other: ReadonlySet<string>): boolean {
  return one.size === other.size && [...one].every((id) => other.has(id));
}

function itemChoice(part: PickedPart, ids: ReadonlySet<string>): ItemChoice {
  const { rootId } = viewState;
  const shortcut = shortcutsOf[part].find((each) =>
    isSameSet(ids, shortcutIds(part, each, rootId)),
  );
  if (shortcut != null) {
    return { shortcut };
  }
  const items = bookItems(part, rootId);
  return { leftOut: new Set(items.flatMap(({ id }) => (ids.has(id) ? [] : [id]))) };
}

function keep(selection: Selection): void {
  bookSelection.change(selection);
  const { choices, leftOutParts } = selection;
  const picked = [...choices].map(([part, choice]) => [
    part,
    'shortcut' in choice ? choice.shortcut : [...choice.leftOut],
  ]);
  const stored: unknown = Object.fromEntries([[LEFT_OUT_FIELD, [...leftOutParts]], ...picked]);
  storeText(StorageKey.BOOK, JSON.stringify(stored));
}

function textsOf(value: unknown): ReadonlyArray<string> {
  return Array.isArray(value) ? value.filter((each) => typeof each === 'string') : [];
}

function withPart(part: BookPart): ReadonlySet<BookPart> {
  return new Set(bookSelection.current().leftOutParts).add(part);
}

function withoutPart(part: BookPart): ReadonlySet<BookPart> {
  return new Set([...bookSelection.current().leftOutParts].filter((other) => other !== part));
}

type ItemChoice = ItemsLeftOut | ShortcutChoice;

type ItemsLeftOut = { leftOut: ReadonlySet<string> };

type Selection = {
  choices: ReadonlyMap<PickedPart, ItemChoice>;
  leftOutParts: ReadonlySet<BookPart>;
};

type ShortcutChoice = { shortcut: ItemShortcut };
