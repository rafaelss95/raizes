import { elementOf } from '#source/client/page/dom';

const STATUS_CLASS = 'suggestion-message';

export function showFormError(form: string, text: string): void {
  setStatus(form, text, `${STATUS_CLASS} error`);
}

export function showFormStatus(form: string, text: string | null): void {
  setStatus(form, text, STATUS_CLASS);
}

function setStatus(form: string, text: string | null, className: string): void {
  const status = elementOf(`${form}-status`, HTMLElement);
  status.className = className;
  status.textContent = text;
}
