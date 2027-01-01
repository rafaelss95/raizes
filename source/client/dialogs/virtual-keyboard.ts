import { isHidden } from '#source/client/controls/elements';
import { elementOf, isPhone } from '#source/client/page/dom';

const FOCUS_DELAY_IN_MILLISECONDS = 50;
const MINIMUM_KEYBOARD_HEIGHT_IN_PIXELS = 60;
const OPENING_TIME_IN_MILLISECONDS = 350;
const OPEN_CLASS = 'keyboard-open';
const formDialogIds = [
  'correction-modal',
  'dates-modal',
  'edit-modal',
  'hypothesis-modal',
  'proposal-modal',
  'questions-modal',
  'recollection-modal',
  'search-modal',
  'suggestion-modal',
  'suggestions-modal',
  'unlink-modal',
] as const;

export function startVirtualKeyboard(): void {
  if (visualViewport != null) {
    followKeyboard(visualViewport);
  }
}

function followKeyboard(screen: VisualViewport): void {
  const liftDialogs = (): void => {
    for (const id of formDialogIds) {
      liftDialog(elementOf(id, HTMLElement), screen);
    }
  };
  const observer = new MutationObserver(() => {
    setTimeout(liftDialogs, FOCUS_DELAY_IN_MILLISECONDS);
    setTimeout(liftDialogs, OPENING_TIME_IN_MILLISECONDS);
  });
  for (const id of formDialogIds) {
    observer.observe(elementOf(id, HTMLElement), { attributeFilter: ['hidden'], attributes: true });
  }
  screen.addEventListener('resize', liftDialogs);
  screen.addEventListener('scroll', liftDialogs);
  document.addEventListener('focusin', () => {
    setTimeout(liftDialogs, FOCUS_DELAY_IN_MILLISECONDS);
  });
}

function liftDialog(dialog: HTMLElement, { height, offsetTop }: VisualViewport): void {
  const keyboardHeight = innerHeight - height - offsetTop;
  if (isHidden(dialog) || !isPhone() || keyboardHeight <= MINIMUM_KEYBOARD_HEIGHT_IN_PIXELS) {
    dialog.classList.remove(OPEN_CLASS);
    dialog.style.removeProperty('--visual-height');
    dialog.style.removeProperty('--visual-top');
    return;
  }
  dialog.style.setProperty('--visual-height', `${String(Math.round(height))}px`);
  dialog.style.setProperty('--visual-top', `${String(Math.round(offsetTop))}px`);
  dialog.classList.add(OPEN_CLASS);
  const { activeElement } = document;
  if (dialog.contains(activeElement)) {
    activeElement?.scrollIntoView({ block: 'center' });
  }
}
