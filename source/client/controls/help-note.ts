import { pageAction } from '#source/client/app/page-actions';
import { closestElement, isInside } from '#source/client/controls/elements';
import { helpNotePlacement } from '#source/client/controls/tooltip-placement';
import { elementOf } from '#source/client/page/dom';

const OPENER_SELECTOR = '[data-help], [data-glossary-word]';
const note: HelpNote = { element: null, opener: null };

export function hideHelpNote(): void {
  note.element?.toggleAttribute('hidden', true);
  note.opener?.setAttribute('aria-expanded', 'false');
  note.opener = null;
}

export function startHelpNote(): void {
  const element = document.createElement('div');
  element.className = 'help-note';
  element.dataset.part = 'help-note';
  element.dataset.scrollArea = '';
  element.hidden = true;
  element.tabIndex = -1;
  element.setAttribute('role', 'dialog');
  document.body.append(element);
  Object.assign(note, { element, opener: null });
  document.addEventListener('click', pressHelpButton, true);
  listenToLeaving(element);
  addEventListener('popstate', hideHelpNote);
  addEventListener('resize', placeNote);
  addEventListener(
    'scroll',
    (event) => {
      if (!isInside(element, event)) {
        placeNote();
      }
    },
    true,
  );
}

export function toggleHelpNote(opener: HTMLElement, { html, label }: Explanation): void {
  const { element } = note;
  const wasOpen = opener === note.opener;
  hideHelpNote();
  if (wasOpen || element == null) {
    return;
  }
  note.opener = opener;
  opener.setAttribute('aria-expanded', 'true');
  element.innerHTML = html;
  element.setAttribute('aria-label', label);
  element.hidden = false;
  element.scrollTop = 0;
  placeNote();
  element.focus({ preventScroll: true });
}

function listenToLeaving(element: HTMLElement): void {
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!isInside(element, event) && closestElement(event, OPENER_SELECTOR) == null) {
        hideHelpNote();
      }
    },
    true,
  );
  addEventListener(
    'keydown',
    (event) => {
      const { opener } = note;
      if (event.key === 'Escape' && opener != null) {
        event.stopImmediatePropagation();
        hideHelpNote();
        opener.focus({ preventScroll: true });
      }
    },
    true,
  );
}

function placeNote(): void {
  const { element, opener } = note;
  if (element == null || opener == null) {
    return;
  }
  const button = opener.getBoundingClientRect();
  if (!opener.isConnected || button.bottom < 0 || button.top > innerHeight) {
    hideHelpNote();
    return;
  }
  element.style.maxHeight = '';
  const { left, maximumHeight, top } = helpNotePlacement({
    button,
    screen: { height: innerHeight, width: innerWidth },
    tooltip: element.getBoundingClientRect(),
  });
  Object.assign(element.style, { left: `${String(left)}px`, top: `${String(top)}px` });
  if (maximumHeight != null) {
    element.style.maxHeight = `${String(maximumHeight)}px`;
  }
}

function pressHelpButton(event: Event): void {
  const button = closestElement(event, '[data-help]');
  if (button == null) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const { help = '', subject } = button.dataset;
  if (subject == null) {
    toggleHelpNote(button, {
      html: elementOf(`help-text-${help}`, HTMLElement).innerHTML,
      label: button.getAttribute('aria-label') ?? '',
    });
  } else {
    pageAction('explainLevels')(button);
  }
}

type Explanation = { html: string; label: string };

type HelpNote = { element: HTMLElement | null; opener: HTMLElement | null };
