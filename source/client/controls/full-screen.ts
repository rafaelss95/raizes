import { ignoreFailure, isHidden } from '#source/client/controls/elements';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { fullScreenCopy } from '#source/client/texts/controls-texts';

const ENTER_SCALE = 0.94;
const FULL_SCREEN_CLASS = 'full-screen';
const LEAVE_SCALE = 1.05;
const OPEN_DIALOG_SELECTOR =
  '.suggestion-modal:not([hidden]), [data-element="notifications-panel"]:not([hidden]), [data-element="opening"]:not([hidden]), [data-element="document"]:not([hidden]), [data-element="journey"]:not([hidden])';
const request = { isPending: false };

export function startFullScreen(): void {
  for (const button of fullScreenButtons()) {
    button.addEventListener('click', () => {
      setFullScreen(!isFullScreen());
    });
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement == null && !request.isPending) {
      setFullScreen(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isTreeAlone()) {
      setFullScreen(false);
    }
  });
}

async function askBrowser(): Promise<void> {
  const isActive = document.fullscreenElement != null;
  const isEntering = isFullScreen();
  if (
    request.isPending ||
    isEntering === isActive ||
    !('requestFullscreen' in document.documentElement)
  ) {
    return;
  }
  request.isPending = true;
  try {
    await (isEntering ? document.documentElement.requestFullscreen() : document.exitFullscreen());
    if (isEntering && document.fullscreenElement == null) {
      setFullScreen(false);
    }
  } catch {
    ignoreFailure();
  }
  request.isPending = false;
  if (isFullScreen() !== isEntering) {
    await askBrowser();
  }
}

function fullScreenButtons(): ReadonlyArray<HTMLElement> {
  return [...document.querySelectorAll<HTMLElement>('[data-full-screen]')];
}

function isFullScreen(): boolean {
  return document.documentElement.classList.contains(FULL_SCREEN_CLASS);
}

function isTreeAlone(): boolean {
  return (
    isHidden(elementOf('person-panel', HTMLElement)) &&
    document.querySelector(OPEN_DIALOG_SELECTOR) == null
  );
}

function setFullScreen(isEntering: boolean): void {
  if (isEntering === isFullScreen()) {
    return;
  }
  const label = isEntering ? fullScreenCopy.leave : fullScreenCopy.enter;
  document.documentElement.classList.toggle(FULL_SCREEN_CLASS, isEntering);
  for (const button of fullScreenButtons()) {
    button.dataset.label = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(isEntering));
  }
  if (!isMotionReduced()) {
    const scale = isEntering ? ENTER_SCALE : LEAVE_SCALE;
    document.querySelector('.stage')?.animate(
      [
        { opacity: 0.2, transform: `scale(${String(scale)})` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, easing: SMOOTH_EASING },
    );
  }
  askBrowser().catch(ignoreFailure);
}
