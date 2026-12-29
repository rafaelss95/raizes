import { ignoreFailure, isHidden } from '#source/client/controls/elements';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { fullScreenCopy } from '#source/client/texts/controls-texts';

const ENTER_SCALE = 0.94;
const FULL_SCREEN_CLASS = 'full-screen';
const LEAVE_SCALE = 1.05;
const MOVE_TIME_IN_MILLISECONDS = 420;
const OPEN_DIALOG_SELECTOR =
  '.suggestion-modal:not([hidden]), [data-element="opening"]:not([hidden]), [data-element="document"]:not([hidden]), [data-element="journey"]:not([hidden])';
const START_OPACITY = 0.2;

export function startFullScreen(): void {
  for (const button of fullScreenButtons()) {
    button.addEventListener('click', () => {
      setFullScreen(!isFullScreen());
    });
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement == null) {
      setFullScreen(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isTreeAlone()) {
      setFullScreen(false);
    }
  });
}

async function askBrowser(isEntering: boolean): Promise<void> {
  const isActive = document.fullscreenElement != null;
  if (isEntering === isActive || !('requestFullscreen' in document.documentElement)) {
    return;
  }
  try {
    await (isEntering ? document.documentElement.requestFullscreen() : document.exitFullscreen());
  } catch {
    ignoreFailure();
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
        { opacity: START_OPACITY, transform: `scale(${String(scale)})` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: MOVE_TIME_IN_MILLISECONDS, easing: SMOOTH_EASING },
    );
  }
  askBrowser(isEntering).catch(ignoreFailure);
}
