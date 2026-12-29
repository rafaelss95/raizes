import { Countdown } from '#source/client/controls/countdown';
import { isInside } from '#source/client/controls/elements';
import { helpTipPlacement } from '#source/client/controls/tip-placement';
import { elementOf } from '#source/client/page/dom';

const HIDE_DELAY_IN_MILLISECONDS = 150;
const hiding = new Countdown();
const opened = { button: null, isPinned: false } as {
  button: HTMLElement | null;
  isPinned: boolean;
};

export function hideHelpTip(): void {
  if (opened.button != null) {
    tipOf(opened.button).hidden = true;
    opened.button.setAttribute('aria-expanded', 'false');
  }
  opened.button = null;
  opened.isPinned = false;
}

export function startHelpTips(): void {
  for (const button of document.querySelectorAll<HTMLElement>('.help-button[data-tip]')) {
    listenToButton(button);
  }
  document.addEventListener('pointerdown', (event) => {
    if (
      opened.button != null &&
      !isInside(opened.button, event) &&
      !isInside(tipOf(opened.button), event)
    ) {
      hideHelpTip();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      hideHelpTip();
    }
  });
  addEventListener('resize', placeOpenTip);
  addEventListener('scroll', placeOpenTip, true);
}

function hideUnpinned(button: HTMLElement): void {
  if (!opened.isPinned && opened.button === button) {
    hideHelpTip();
  }
}

function listenToButton(button: HTMLElement): void {
  const tip = tipOf(button);
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (opened.button === button && opened.isPinned) {
      hideHelpTip();
    } else {
      showTip(button);
      opened.isPinned = true;
    }
  });
  button.addEventListener('mouseenter', () => {
    hiding.stop();
    if (!opened.isPinned || opened.button === button) {
      showTip(button);
    }
  });
  button.addEventListener('mouseleave', () => {
    hiding.restart(() => {
      if (!tip.matches(':hover')) {
        hideUnpinned(button);
      }
    }, HIDE_DELAY_IN_MILLISECONDS);
  });
  button.addEventListener('focus', () => {
    showTip(button);
  });
  button.addEventListener('blur', () => {
    hideUnpinned(button);
  });
  tip.addEventListener('mouseleave', () => {
    hideUnpinned(button);
  });
}

function placeOpenTip(): void {
  if (opened.button == null) {
    return;
  }
  const { style } = tipOf(opened.button);
  style.bottom = 'auto';
  style.left = '0px';
  style.margin = '0';
  style.maxHeight = '';
  style.overflowY = '';
  style.position = 'fixed';
  style.right = 'auto';
  style.top = '0px';
  const { offsetHeight, offsetWidth } = tipOf(opened.button);
  const { left, maximumHeight, top } = helpTipPlacement({
    button: opened.button.getBoundingClientRect(),
    screen: { height: innerHeight, width: innerWidth },
    tip: { height: offsetHeight, width: offsetWidth },
  });
  if (maximumHeight != null) {
    style.maxHeight = `${String(maximumHeight)}px`;
    style.overflowY = 'auto';
  }
  style.left = `${String(left)}px`;
  style.top = `${String(top)}px`;
}

function showTip(button: HTMLElement): void {
  if (opened.button !== button) {
    hideHelpTip();
  }
  tipOf(button).hidden = false;
  button.setAttribute('aria-expanded', 'true');
  opened.button = button;
  placeOpenTip();
}

function tipOf(button: HTMLElement): HTMLElement {
  return elementOf(`tip-${button.dataset.tip ?? ''}`, HTMLElement);
}
