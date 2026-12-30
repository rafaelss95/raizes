import type { Environment } from '#source/infrastructure/cloudflare';
import { normalizedEmail } from '#source/infrastructure/email';
import { parsedJson } from '#source/infrastructure/json-values';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const OFF_TEXT = 'off';
const ON_TEXT = 'on';

export function mailSettings(environment: Environment): MailSettings | null {
  const { EMAIL_APP_PASSWORD: password = '', EMAIL_SENDER = '', SITE_ADDRESS } = environment;
  const sender = normalizedEmail(EMAIL_SENDER);
  return sender == null || password.trim().length === 0 || SITE_ADDRESS == null
    ? null
    : { password, sender, siteAddress: SITE_ADDRESS };
}

export async function isEmailNewsOn(environment: Environment, email: string): Promise<boolean> {
  return (await environment.SUGESTOES.get(`${KeyPrefix.EMAIL_NEWS_CHOICE}${email}`)) !== OFF_TEXT;
}

export async function storeEmailChoice(
  environment: Environment,
  email: string,
  isOn: boolean,
): Promise<void> {
  const key = `${KeyPrefix.EMAIL_NEWS_CHOICE}${email}`;
  await environment.SUGESTOES.put(key, isOn ? ON_TEXT : OFF_TEXT);
}

export async function storeToldIds(
  environment: Environment,
  email: string,
  ids: ReadonlyArray<string>,
): Promise<void> {
  const key = `${KeyPrefix.EMAIL_NEWS_TOLD}${email}`;
  await environment.SUGESTOES.put(key, JSON.stringify(ids));
}

export async function toldIds(
  environment: Environment,
  email: string,
): Promise<ReadonlyArray<string>> {
  const key = `${KeyPrefix.EMAIL_NEWS_TOLD}${email}`;
  const told = parsedJson(await environment.SUGESTOES.get(key));
  return Array.isArray(told) ? told.filter((id) => typeof id === 'string') : [];
}

export type MailSettings = { password: string; sender: string; siteAddress: string };
