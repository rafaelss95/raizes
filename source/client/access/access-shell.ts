import { elementOf } from '#source/client/page/dom';
import { accessTexts, guestNoteText } from '#source/client/texts/access-texts';
import { givenProfileOrNull, isGuestProfile } from '#source/infrastructure/access-profile';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';

export enum StatusTone {
  FAILURE = 'failure',
  NEUTRAL = 'neutral',
  SUCCESS = 'success',
}

export function bodyElement(): HTMLElement {
  return elementOf('access-body', HTMLElement);
}

export function show(heading: string, body: string, foot: string): void {
  elementOf('access-heading', HTMLElement).innerHTML = heading;
  bodyElement().innerHTML = body;
  elementOf('access-foot', HTMLElement).innerHTML = foot;
}

export function showProfileFields({ value }: HTMLSelectElement): void {
  const isGuest = isGuestProfile(givenProfileOrNull(value));
  elementOf('access-person-field', HTMLElement).hidden = isGuest;
  elementOf('access-term-field', HTMLElement).hidden = !isGuest;
  elementOf('access-hint', HTMLElement).textContent = isGuest
    ? guestNoteText(GUEST_SESSION_IN_HOURS)
    : accessTexts.familyNote;
}

export function shownWindow(html: string, titleId: string, textId: string): HTMLDialogElement {
  const windowElement = document.createElement('dialog');
  windowElement.className = 'access-window';
  windowElement.setAttribute('aria-describedby', textId);
  windowElement.setAttribute('aria-labelledby', titleId);
  windowElement.innerHTML = html;
  let isBackdropPressed = false;
  windowElement.addEventListener('pointerdown', ({ target }) => {
    isBackdropPressed = target === windowElement;
  });
  windowElement.addEventListener('click', ({ target }) => {
    const isCloseButton =
      target instanceof Element && target.closest('[data-access-close]') != null;
    if (isCloseButton || (isBackdropPressed && target === windowElement)) {
      windowElement.close();
    }
  });
  windowElement.addEventListener('close', () => windowElement.remove());
  windowElement.addEventListener('keydown', (event) => event.stopPropagation());
  document.body.append(windowElement);
  windowElement.showModal();
  return windowElement;
}

export function showStatus(text: string, tone: StatusTone): void {
  const status = document.querySelector<HTMLElement>('[data-element="access-status"]');
  if (status != null) {
    status.dataset.tone = tone;
    status.replaceChildren(text);
  }
}
