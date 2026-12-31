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
    environmentFor(store, options.email ?? RELATIVE_EMAIL, options.siteFiles),
  );
  const text = await response.text();
  return { body: jsonOrNull(text), response, text };
}

export function environmentFor(
  store: MemoryStore,
  email: string,
  siteFiles: Readonly<Record<string, string>> = {},
): Environment {
  return {
    ACCESS_ADMINISTRATORS: ADMINISTRATOR_EMAIL,
    ADMIN_TOKEN: ADMINISTRATOR_TOKEN,
    ASSETS: {
      fetch: (request): Promise<Response> => {
        const { pathname } = new URL(new Request(request).url);
        return Promise.resolve(new Response(siteFiles[pathname.slice(1)] ?? SITE_FILE_TEXT));
      },
    },
    AUTHENTICATION_MODE: 'development',
    DEVELOPMENT_EMAIL: email,
    SUGESTOES: store,
  };
}

export function review(store: MemoryStore, id: string, body: JsonRecord): Promise<WorkerAnswer> {
  return sendJson(store, 'PATCH', `/api/sugestoes/${id}`, { ...body, email: ADMINISTRATOR_EMAIL });
}

export function sendJson(
  store: MemoryStore,
  method: string,
  path: string,
  { email = RELATIVE_EMAIL, ...body }: JsonMessage,
): Promise<WorkerAnswer> {
  return callWorker(store, method, path, {
    body: JSON.stringify(body),
    email,
    headers: { 'content-type': 'application/json' },
  });
}

export function sendSuggestion(
  store: MemoryStore,
  body: JsonRecord,
  email: string = RELATIVE_EMAIL,
): Promise<WorkerAnswer> {
  return sendJson(store, 'POST', '/api/sugestoes', { ...body, email });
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
  body?: ArrayBuffer | string;
  email?: string;
  headers?: Readonly<Record<string, string>>;
  isAdministrator?: boolean;
  siteFiles?: Readonly<Record<string, string>>;
};

type JsonMessage = JsonRecord & MessageSender;

type MessageSender = { email?: string };

export type WorkerAnswer = { body: unknown; response: Response; text: string };
