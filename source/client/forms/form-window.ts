import { ignoreFailure, isHidden } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';

const OPEN_LIST_SELECTOR = '.select-popup.floating-popup:not([hidden])';

export function listenToFormWindow({ closeWithQuestion, form, submit }: FormWindow): void {
  const windowElement = elementOf(`${form}-modal`, HTMLElement);
  elementOf(`${form}-cancel`, HTMLElement).addEventListener('click', closeWithQuestion);
  windowElement.addEventListener('click', (event) => {
    const isCloseButton =
      event.target instanceof Element && event.target.closest('[data-dismiss]') != null;
    if (event.target === windowElement || isCloseButton) {
      closeWithQuestion();
    }
  });
  document.addEventListener('keydown', (event) => {
    const isListOpen = document.querySelector(OPEN_LIST_SELECTOR) != null;
    if (event.key === 'Escape' && !isHidden(windowElement) && !isListOpen) {
      event.stopImmediatePropagation();
      closeWithQuestion();
    }
  });
  elementOf(`${form}-form`, HTMLFormElement).addEventListener('submit', (event) => {
    event.preventDefault();
    submit().catch(ignoreFailure);
  });
}

type FormWindow = { closeWithQuestion: () => void; form: string; submit: () => Promise<void> };
