import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { MemoryStore } from '#tests/support/memory-store';
import { valueAt } from '#source/infrastructure/json-values';
import worker from '#source/infrastructure/worker';

const ADMINISTRATOR_TOKEN = 'test-token';
const ORIGIN = 'http://localhost';
export const ADMINISTRATOR_EMAIL = 'owner@example.test';
export const RELATIVE_EMAIL = 'relative@example.test';
export const SITE_FILE_TEXT = 'site file';

export async function callWorker(
  store: MemoryStore,
  method: string,
  path: string,
  options: CallOptions = {},
): Promise<WorkerAnswer> {
  const headers = new Headers(options.headers);
  if (options.isAdministrator === true) {
    headers.set('authorization', `Bearer ${ADMINISTRATOR_TOKEN}`);
  }
  const response = await worker.fetch(
    new Request(`${ORIGIN}${path}`, {
      headers,
      method,
      ...(options.body != null && { body: options.body }),
    }),
    environmentFor(store, options.email ?? RELATIVE_EMAIL),
  );
  const text = await response.text();
  return { body: jsonOrNull(text), response, text };
}

export function environmentFor(store: MemoryStore, email: string): Environment {
  return {
    ACCESS_ADMINISTRATORS: ADMINISTRATOR_EMAIL,
    ADMIN_TOKEN: ADMINISTRATOR_TOKEN,
    ASSETS: { fetch: () => Promise.resolve(new Response(SITE_FILE_TEXT)) },
    AUTHENTICATION_MODE: 'development',
    DEVELOPMENT_EMAIL: email,
    SUGESTOES: store,
  };
}

export function sendSuggestion(store: MemoryStore, body: JsonRecord): Promise<WorkerAnswer> {
  return callWorker(store, 'POST', '/api/sugestoes', {
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

export function listAt(value: unknown, key: string): ReadonlyArray<unknown> {
  const list: unknown = valueAt(value, key);
  return Array.isArray(list) ? list : [];
}

export function storedRecord(store: MemoryStore, part: string): unknown {
  const entry = [...store.entries.values()].find(({ text }) => text.includes(part));
  return jsonOrNull(entry?.text ?? '');
}

function jsonOrNull(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export type CallOptions = {
  body?: string;
  email?: string;
  headers?: Readonly<Record<string, string>>;
  isAdministrator?: boolean;
};

export type WorkerAnswer = { body: unknown; response: Response; text: string };
