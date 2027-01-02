import { closestElement } from '#source/client/controls/elements';
import { showToast } from '#source/client/controls/messages';
import {
  besideTooltipPlacement,
  iconTooltipPlacement,
} from '#source/client/controls/tooltip-placement';

const LOCKED_FIELD_SELECTOR = '.stored';
const TOUCH = 'touch';
const TOOLTIP_SELECTOR = '[data-label]';
const iconTooltip: IconTooltip = { button: null, element: null, isTouched: false };

export function startIconTooltips(): void {
  const element = document.createElement('div');
  element.className = 'icon-tooltip';
  element.dataset.part = 'icon-tooltip';
  element.hidden = true;
  element.setAttribute('role', 'tooltip');
  document.body.append(element);
  Object.assign(iconTooltip, { button: null, element, isTouched: false });
  listenToPointer();
  document.addEventListener('focusin', (event) => {
    const button = closestElement(event, TOOLTIP_SELECTOR);
    if (!iconTooltip.isTouched && button?.matches(':focus-visible') === true) {
      showIconTooltip(button);
    }
  });
  document.addEventListener('focusout', leaveButton);
  document.addEventListener('click', leaveButton, true);
  document.addEventListener('click', (event) => {
    const field = closestElement(event, LOCKED_FIELD_SELECTOR);
    if (field == null) {
      return;
    }
    if (iconTooltip.isTouched) {
      showToast(field.dataset.label ?? '');
    } else {
      showIconTooltip(field);
    }
  });
  addEventListener('scroll', hideIconTooltip, true);
}

function hideIconTooltip(): void {
  iconTooltip.element?.toggleAttribute('hidden', true);
}

function leaveButton(): void {
  iconTooltip.button = null;
  hideIconTooltip();
}

function listenToPointer(): void {
  document.addEventListener('pointerover', (event) => {
    const button = closestElement(event, TOOLTIP_SELECTOR);
    const isHovering = event.pointerType !== TOUCH;
    if (isHovering && button != null && button !== iconTooltip.button) {
      showIconTooltip(button);
    }
  });
  document.addEventListener('pointerout', (event) => {
    const button = closestElement(event, TOOLTIP_SELECTOR);
    const { relatedTarget } = event;
    const isStillInside = relatedTarget instanceof Node && button?.contains(relatedTarget) === true;
    if (button != null && !isStillInside) {
      leaveButton();
    }
  });
  document.addEventListener(
    'pointerdown',
    (event) => {
      iconTooltip.isTouched = event.pointerType === TOUCH;
      if (iconTooltip.isTouched) {
        leaveButton();
      }
    },
    true,
  );
  document.addEventListener(
    'keydown',
    () => {
      iconTooltip.isTouched = false;
    },
    true,
  );
}

function showIconTooltip(button: HTMLElement): void {
  const { element } = iconTooltip;
  if (element == null) {
    return;
  }
  iconTooltip.button = button;
  (button.closest('dialog:not([aria-modal="false"])') ?? document.body).append(element);
  element.textContent = button.dataset.label ?? button.ariaLabel ?? '';
  element.hidden = false;
  const placement = button.matches('.place') ? besideTooltipPlacement : iconTooltipPlacement;
  const { left, top } = placement({
    button: button.getBoundingClientRect(),
    screen: { height: innerHeight, width: innerWidth },
    tooltip: { height: element.offsetHeight, width: element.offsetWidth },
  });
  element.style.left = `${String(left)}px`;
  element.style.top = `${String(top)}px`;
}

type IconTooltip = { button: HTMLElement | null; element: HTMLElement | null; isTouched: boolean };
