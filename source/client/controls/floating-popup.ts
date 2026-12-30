import { closestElement, isHidden } from '#source/client/controls/elements';
import {
  floatingListHeight,
  floatingPlacement,
  floatingWidth,
  maximumFloatingWidth,
} from '#source/client/controls/popup-placement';
import { elementOf } from '#source/client/page/dom';

const FLOATING_CLASS = 'floating-popup';
const floatingProperties = [
  'bottom',
  'left',
  'max-height',
  'max-width',
  'min-width',
  'overflow-y',
  'position',
  'right',
  'top',
  'width',
] as const;
const homes = new WeakMap<HTMLElement, PopupHome>();

export function floatPopup(popup: HTMLElement, button: HTMLElement): void {
  if (!isInsideOpenSurface(button)) {
    return;
  }
  if (!homes.has(popup)) {
    const host = button.closest('dialog') ?? document.body;
    homes.set(popup, { host, next: popup.nextSibling, parent: popup.parentNode });
    host.append(popup);
  }
  popup.classList.add(FLOATING_CLASS);
  popup.classList.remove('right');
  placePopup(popup, button);
}

export function isInFloatedPopup(event: Event): boolean {
  return closestElement(event, `.${FLOATING_CLASS}`) != null;
}

export function returnPopup(popup: HTMLElement): void {
  const home = homes.get(popup);
  if (home == null) {
    return;
  }
  popup.classList.remove(FLOATING_CLASS);
  for (const property of floatingProperties) {
    popup.style.removeProperty(property);
  }
  if (popup.parentNode === home.host) {
    const next = home.next?.parentNode === home.parent ? home.next : null;
    home.parent?.insertBefore(popup, next);
  }
  homes.delete(popup);
}

function isInsideOpenSurface(button: HTMLElement): boolean {
  if (button.closest('dialog') != null) {
    return true;
  }
  const drawer = elementOf('filters-drawer', HTMLElement);
  const suggestionDialog = elementOf('suggestion-modal', HTMLElement);
  return (
    (drawer.classList.contains('open') && drawer.contains(button)) ||
    (!isHidden(suggestionDialog) && suggestionDialog.contains(button))
  );
}

function limitHeight(popup: HTMLElement, maximumHeight: number | null): void {
  const list = popup.querySelector<HTMLElement>('.select-list');
  if (maximumHeight == null) {
    popup.style.removeProperty('overflow-y');
    return;
  }
  popup.style.setProperty('max-height', pixels(maximumHeight));
  if (list == null) {
    popup.style.setProperty('overflow-y', 'auto');
    return;
  }
  const otherContentHeight = popup.scrollHeight - list.offsetHeight;
  list.style.maxHeight = pixels(floatingListHeight(maximumHeight, otherContentHeight));
  popup.style.setProperty('overflow-y', 'hidden');
}

function pixels(length: number): string {
  return `${String(length)}px`;
}

function placePopup(popup: HTMLElement, button: HTMLElement): void {
  const bounds = button.getBoundingClientRect();
  const isSearchable = popup.querySelector('.select-search') != null;
  const width = pixels(floatingWidth(bounds.width, innerWidth, isSearchable));
  setProperties(popup, {
    bottom: 'auto',
    'max-height': '',
    'max-width': pixels(maximumFloatingWidth(innerWidth)),
    'min-width': width,
    position: 'fixed',
    right: 'auto',
    width,
  });
  popup.querySelector<HTMLElement>('.select-list')?.style.removeProperty('max-height');
  const { left, maximumHeight, top } = floatingPlacement({
    button: bounds,
    popup: { height: popup.offsetHeight, width: popup.offsetWidth },
    screen: { height: innerHeight, width: innerWidth },
  });
  setProperties(popup, { left: pixels(left), top: pixels(top) });
  limitHeight(popup, maximumHeight);
}

function setProperties(popup: HTMLElement, properties: Readonly<Record<string, string>>): void {
  for (const [name, value] of Object.entries(properties)) {
    popup.style.setProperty(name, value);
  }
}

type PopupHome = { host: HTMLElement; next: ChildNode | null; parent: ParentNode | null };
