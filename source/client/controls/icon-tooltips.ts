import { closestElement } from '#source/client/controls/elements';
import { showToast } from '#source/client/controls/messages';
import { changeTooltip, newTooltip } from '#source/client/controls/tooltip-state';

const hoveredButton: HoveredButton = { current: null };
const LOCKED_FIELD_SELECTOR = '.stored';
const TOUCH = 'touch';
const TOOLTIP_SELECTOR = '[data-label]';
const lastPointer = { isTouch: false };

export function startIconTooltips(): void {
  changeTooltip(newTooltip());
  hoveredButton.current = null;
  lastPointer.isTouch = false;
  listenToPointer();
  document.addEventListener('focusin', (event) => {
    const button = closestElement(event, TOOLTIP_SELECTOR);
    if (!lastPointer.isTouch && button?.matches(':focus-visible') === true) {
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
    if (lastPointer.isTouch) {
      showToast(field.dataset.label ?? '');
    } else {
      showIconTooltip(field);
    }
  });
  addEventListener('scroll', hideIconTooltip, true);
}

function hideIconTooltip(): void {
  changeTooltip({ isShown: false });
}

function leaveButton(): void {
  hoveredButton.current = null;
  hideIconTooltip();
}

function listenToPointer(): void {
  document.addEventListener('pointerover', (event) => {
    const button = closestElement(event, TOOLTIP_SELECTOR);
    const isHovering = event.pointerType !== TOUCH;
    if (isHovering && button != null && button !== hoveredButton.current) {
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
      lastPointer.isTouch = event.pointerType === TOUCH;
      if (lastPointer.isTouch) {
        leaveButton();
      }
    },
    true,
  );
  document.addEventListener(
    'keydown',
    () => {
      lastPointer.isTouch = false;
    },
    true,
  );
}

function showIconTooltip(button: HTMLElement): void {
  hoveredButton.current = button;
  changeTooltip({ button, isShown: true, text: button.dataset.label ?? button.ariaLabel ?? '' });
}

type HoveredButton = { current: HTMLElement | null };
