import { Countdown } from '#source/client/controls/countdown';
import { isInside } from '#source/client/controls/elements';
import { helpTooltipPlacement } from '#source/client/controls/tooltip-placement';
import { elementOf } from '#source/client/page/dom';

const HIDE_DELAY_IN_MILLISECONDS = 150;
const hiding = new Countdown();
const opened: OpenedTooltip = { button: null, isPinned: false };

export function hideHelpTooltip(): void {
  if (opened.button != null) {
    tooltipOf(opened.button).hidden = true;
    opened.button.setAttribute('aria-expanded', 'false');
  }
  opened.button = null;
  opened.isPinned = false;
}

export function listenToHelpButtons(container: ParentNode): void {
  for (const button of container.querySelectorAll<HTMLElement>('.help-button[data-tooltip]')) {
    listenToButton(button);
  }
}

export function startHelpTooltips(): void {
  listenToHelpButtons(document);
  for (const tooltip of document.querySelectorAll<HTMLElement>('.rich-tooltip')) {
    tooltip.addEventListener('mouseleave', () => {
      if (opened.button != null) {
        hideUnpinned(opened.button);
      }
    });
  }
  document.addEventListener('pointerdown', (event) => {
    if (
      opened.button != null &&
      !isInside(opened.button, event) &&
      !isInside(tooltipOf(opened.button), event)
    ) {
      hideHelpTooltip();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      hideHelpTooltip();
    }
  });
  addEventListener('resize', placeOpenTooltip);
  addEventListener('scroll', placeOpenTooltip, true);
}

function hideUnpinned(button: HTMLElement): void {
  if (!opened.isPinned && opened.button === button) {
    hideHelpTooltip();
  }
}

function listenToButton(button: HTMLElement): void {
  const tooltip = tooltipOf(button);
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (opened.button === button && opened.isPinned) {
      hideHelpTooltip();
    } else {
      showTooltip(button);
      opened.isPinned = true;
    }
  });
  button.addEventListener('mouseenter', () => {
    hiding.stop();
    if (!opened.isPinned || opened.button === button) {
      showTooltip(button);
    }
  });
  button.addEventListener('mouseleave', () => {
    hiding.restart(() => {
      if (!tooltip.matches(':hover')) {
        hideUnpinned(button);
      }
    }, HIDE_DELAY_IN_MILLISECONDS);
  });
  button.addEventListener('focus', () => {
    showTooltip(button);
  });
  button.addEventListener('blur', () => {
    hideUnpinned(button);
  });
}

function placeOpenTooltip(): void {
  if (opened.button == null) {
    return;
  }
  const { style } = tooltipOf(opened.button);
  style.bottom = 'auto';
  style.left = '0px';
  style.maxHeight = '';
  style.overflowY = '';
  style.position = 'fixed';
  style.right = 'auto';
  style.top = '0px';
  const { offsetHeight, offsetWidth } = tooltipOf(opened.button);
  const { left, maximumHeight, top } = helpTooltipPlacement({
    button: opened.button.getBoundingClientRect(),
    screen: { height: innerHeight, width: innerWidth },
    tooltip: { height: offsetHeight, width: offsetWidth },
  });
  if (maximumHeight != null) {
    style.maxHeight = `${String(maximumHeight)}px`;
    style.overflowY = 'auto';
  }
  style.left = `${String(left)}px`;
  style.top = `${String(top)}px`;
}

function showTooltip(button: HTMLElement): void {
  if (opened.button !== button) {
    hideHelpTooltip();
  }
  tooltipOf(button).hidden = false;
  button.setAttribute('aria-expanded', 'true');
  opened.button = button;
  placeOpenTooltip();
}

function tooltipOf(button: HTMLElement): HTMLElement {
  return elementOf(`tooltip-${button.dataset.tooltip ?? ''}`, HTMLElement);
}

type OpenedTooltip = { button: HTMLElement | null; isPinned: boolean };
