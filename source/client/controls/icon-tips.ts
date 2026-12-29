import { closestElement } from '#source/client/controls/elements';
import { iconTipPlacement } from '#source/client/controls/tip-placement';

const LOCKED_FIELD_SELECTOR = '.stored';
const TIP_SELECTOR = '[data-label]:not(.help-button)';
const iconTip = { button: null, element: null } as {
  button: HTMLElement | null;
  element: HTMLElement | null;
};

export function startIconTips(): void {
  const element = document.createElement('div');
  element.className = 'icon-tooltip';
  element.hidden = true;
  element.setAttribute('role', 'tooltip');
  document.body.append(element);
  iconTip.element = element;
  listenToPointer();
  document.addEventListener('focusin', (event) => {
    const button = closestElement(event, TIP_SELECTOR);
    if (button?.matches(':focus-visible') === true) {
      showIconTip(button);
    }
  });
  document.addEventListener('focusout', leaveButton);
  document.addEventListener('click', leaveButton, true);
  document.addEventListener('click', (event) => {
    const field = closestElement(event, LOCKED_FIELD_SELECTOR);
    if (field != null) {
      showIconTip(field);
    }
  });
  addEventListener('scroll', hideIconTip, true);
}

function hideIconTip(): void {
  iconTip.element?.toggleAttribute('hidden', true);
}

function leaveButton(): void {
  iconTip.button = null;
  hideIconTip();
}

function listenToPointer(): void {
  document.addEventListener('mouseover', (event) => {
    const button = closestElement(event, TIP_SELECTOR);
    if (button != null && button !== iconTip.button) {
      showIconTip(button);
    }
  });
  document.addEventListener('mouseout', (event) => {
    const button = closestElement(event, TIP_SELECTOR);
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

function showIconTip(button: HTMLElement): void {
  const { element } = iconTip;
  if (element == null) {
    return;
  }
  iconTip.button = button;
  element.textContent = button.dataset.label ?? button.ariaLabel ?? '';
  element.hidden = false;
  const { left, top } = iconTipPlacement({
    button: button.getBoundingClientRect(),
    screen: { height: innerHeight, width: innerWidth },
    tip: { height: element.offsetHeight, width: element.offsetWidth },
  });
  element.style.left = `${String(left)}px`;
  element.style.top = `${String(top)}px`;
}
