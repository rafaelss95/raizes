import type { JsonRecord } from '#source/infrastructure/json-values';
import { showFormError, showFormStatus } from '#source/client/forms/form-status';
import { rememberSender } from '#source/client/forms/sender';
import { elementOf } from '#source/client/page/dom';
import { formCopy } from '#source/client/texts/forms-texts';
import { valueAt } from '#source/infrastructure/json-values';
import { wireFields } from '#source/infrastructure/wire-format';

const SUGGESTIONS_ADDRESS = '/api/sugestoes';

export function postSuggestion(fields: JsonRecord): Promise<Response> {
  return fetch(SUGGESTIONS_ADDRESS, {
    body: JSON.stringify(fields),
    headers: { 'content-type': 'application/json' },
    method: 'POST',
  });
}

export async function submitForm({ author, form, onSent, send }: Submission): Promise<void> {
  const button = elementOf(`${form}-send`, HTMLButtonElement);
  button.disabled = true;
  showFormStatus(form, formCopy.saving);
  try {
    const response = await send();
    const body = await jsonBody(response);
    button.disabled = false;
    const isSuccessful = valueAt(body, wireFields.isSuccessful) === true;
    if (isSuccessful) {
      rememberSender(form, author);
    }
    if (isSuccessful && response.ok) {
      showFormStatus(form, null);
      elementOf(`${form}-message`, HTMLTextAreaElement).value = '';
      onSent();
    } else {
      showFormError(form, failureText(body));
    }
  } catch {
    button.disabled = false;
    showFormError(form, formCopy.offline);
  }
}

function failureText(body: unknown): string {
  const failure = valueAt(body, wireFields.failure);
  return typeof failure === 'string' && failure.length > 0 ? failure : formCopy.failure;
}

async function jsonBody(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

type Submission = {
  author: string;
  form: string;
  onSent: () => void;
  send: () => Promise<Response>;
};
