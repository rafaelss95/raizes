import { callApi, jsonOptions } from '#source/client/app/api-client';
import { valueAt } from '#source/infrastructure/json-values';
import { EMAIL_NEWS_PATH } from '#source/infrastructure/wire-format';

export async function loadEmailNews(): Promise<EmailNewsAnswer | null> {
  const { body, failure } = await callApi(EMAIL_NEWS_PATH);
  return failure == null
    ? {
        canTest: valueAt(body, 'canTest') === true,
        isAvailable: valueAt(body, 'isAvailable') === true,
        isOn: valueAt(body, 'isOn') === true,
      }
    : null;
}

export async function saveEmailNews(isOn: boolean): Promise<string | null> {
  const options = jsonOptions('POST', { isOn });
  const { failure } = await callApi(EMAIL_NEWS_PATH, { ...options, keepalive: true });
  return failure;
}

export async function sendTestEmail(): Promise<string | null> {
  const { failure } = await callApi(`${EMAIL_NEWS_PATH}/test`, jsonOptions('POST', {}));
  return failure;
}

type EmailNewsAnswer = { canTest: boolean; isAvailable: boolean; isOn: boolean };
