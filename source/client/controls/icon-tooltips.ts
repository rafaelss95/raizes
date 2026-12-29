import { closestElement } from '#source/client/controls/elements';
import { iconTooltipPlacement } from '#source/client/controls/tooltip-placement';

const LOCKED_FIELD_SELECTOR = '.stored';
const TOOLTIP_SELECTOR = '[data-label]:not(.help-button)';
const iconTooltip: IconTooltip = { button: null, element: null };

export function startIconTooltips(): void {
  const element = document.createElement('div');
  element.className = 'icon-tooltip';
  element.hidden = true;
  element.setAttribute('role', 'tooltip');
  document.body.append(element);
  iconTooltip.element = element;
  listenToPointer();
  document.addEventListener('focusin', (event) => {
    const button = closestElement(event, TOOLTIP_SELECTOR);
    if (button?.matches(':focus-visible') === true) {
      showIconTooltip(button);
    }
  });
  document.addEventListener('focusout', leaveButton);
  document.addEventListener('click', leaveButton, true);
  document.addEventListener('click', (event) => {
    const field = closestElement(event, LOCKED_FIELD_SELECTOR);
    if (field != null) {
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
  document.addEventListener('mouseover', (event) => {
    const button = closestElement(event, TOOLTIP_SELECTOR);
    if (button != null && button !== iconTooltip.button) {
      showIconTooltip(button);
    }
  });
  document.addEventListener('mouseout', (event) => {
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
      if (event.pointerType === 'touch') {
        leaveButton();
      }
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
  element.textContent = button.dataset.label ?? button.ariaLabel ?? '';
  element.hidden = false;
  const { left, top } = iconTooltipPlacement({
    button: button.getBoundingClientRect(),
    screen: { height: innerHeight, width: innerWidth },
    tooltip: { height: element.offsetHeight, width: element.offsetWidth },
  });
  element.style.left = `${String(left)}px`;
  element.style.top = `${String(top)}px`;
}

type IconTooltip = { button: HTMLElement | null; element: HTMLElement | null };
