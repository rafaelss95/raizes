import { ignoreFailure, isHidden } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';

const OPEN_LIST_SELECTOR = '.select-popup.floating-popup:not([hidden])';

export function listenToFormDialog({ closeWithQuestion, form, submit }: FormDialog): void {
  const dialog = elementOf(`${form}-modal`, HTMLElement);
  elementOf(`${form}-cancel`, HTMLElement).addEventListener('click', closeWithQuestion);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeWithQuestion();
    }
  });
  document.addEventListener('keydown', (event) => {
    const isListOpen = document.querySelector(OPEN_LIST_SELECTOR) != null;
    if (event.key === 'Escape' && !isHidden(dialog) && !isListOpen) {
      event.stopImmediatePropagation();
      closeWithQuestion();
    }
  });
  elementOf(`${form}-form`, HTMLFormElement).addEventListener('submit', (event) => {
    event.preventDefault();
    submit().catch(ignoreFailure);
  });
}

type FormDialog = { closeWithQuestion: () => void; form: string; submit: () => Promise<void> };
