import type { JsonRecord } from '#source/infrastructure/json-values';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { formCopy } from '#source/client/texts/forms-texts';
import { valueAt } from '#source/infrastructure/json-values';
import { SUGGESTIONS_PATH, wireFields } from '#source/infrastructure/wire-format';

export function postSuggestion(fields: JsonRecord): Promise<Response> {
  return fetch(SUGGESTIONS_PATH, {
    body: JSON.stringify(fields),
    headers: { 'content-type': 'application/json' },
    method: 'POST',
  });
}

export async function sentAs(
  author: string,
  send: () => Promise<Response>,
): Promise<string | null> {
  try {
    const response = await send();
    const body = await jsonBody(response);
    if (valueAt(body, wireFields.isSuccessful) !== true || !response.ok) {
      return failureText(body);
    }
    storeText(StorageKey.AUTHOR, author);
    return null;
  } catch {
    return formCopy.offline;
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
