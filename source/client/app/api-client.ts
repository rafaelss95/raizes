import type { JsonRecord } from '#source/infrastructure/json-values';
import { takeStartAnswer } from '#source/client/app/start-answers';
import { apiTexts } from '#source/client/texts/api-texts';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { wireFields } from '#source/infrastructure/wire-format';

const refusalStatuses = new Set<number>([HttpStatus.FORBIDDEN, HttpStatus.UNAUTHORIZED]);
const session: SessionWatch = { tellEnded: null };

export function watchSession(listener: () => void): void {
  session.tellEnded = listener;
}

export async function callApi(path: string, options: RequestInit = {}): Promise<ApiAnswer> {
  const known = options.method == null ? takeStartAnswer(path) : null;
  if (known != null) {
    return { body: known, failure: null, isRefused: false };
  }
  try {
    const response = await fetch(path, { ...options, redirect: 'manual' });
    if (response.type === 'opaqueredirect') {
      tellSessionEnded();
      return { body: null, failure: apiTexts.sessionEnded, isRefused: true };
    }
    const body = parsedJson(await response.text());
    return response.ok && isRecord(body)
      ? { body, failure: null, isRefused: false }
      : {
          body: null,
          failure: textOrNull(valueAt(body, wireFields.failure)) ?? apiTexts.failure,
          isRefused: refusalStatuses.has(response.status),
        };
  } catch {
    return { body: null, failure: apiTexts.failure, isRefused: false };
  }
}

export function tellSessionEnded(): void {
  session.tellEnded?.();
}

export function jsonOptions(method: string, body: JsonRecord): RequestInit {
  return { body: JSON.stringify(body), headers: { 'content-type': 'application/json' }, method };
}

export function listAt(value: unknown, key: string): ReadonlyArray<unknown> {
  const list = valueAt(value, key);
  return Array.isArray(list) ? (list as ReadonlyArray<unknown>) : [];
}

export function textAt(value: unknown, key: string): string {
  return textOrNull(valueAt(value, key)) ?? '';
}

export function textOrNull(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export type ApiAnswer = { body: unknown; failure: string | null; isRefused: boolean };

type SessionWatch = { tellEnded: (() => void) | null };
