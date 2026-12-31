import type { JsonRecord } from '#source/infrastructure/json-values';
import type { MemoryStore } from '#tests/support/memory-store';
import type { WorkerAnswer } from '#tests/support/worker-calls';
import { parsedJson } from '#source/infrastructure/json-values';
import worker from '#source/infrastructure/worker';
import { memoryStore } from '#tests/support/memory-store';
import { siteAssets } from '#tests/support/site-assets';
import { environmentFor, RELATIVE_EMAIL } from '#tests/support/worker-calls';

export async function askSite(
  store: MemoryStore,
  path: string,
  { body, email = RELATIVE_EMAIL, method = 'GET' }: SiteQuestion = {},
): Promise<WorkerAnswer> {
  const environment = { ...environmentFor(store, email), ASSETS: siteAssets() };
  const response = await worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { 'content-type': 'application/json' },
      method,
      ...(body != null && { body: JSON.stringify(body) }),
    }),
    environment,
  );
  const text = await response.text();
  return { body: parsedJson(text), response, text };
}

export function linkedStore(personId: string, isAdministrator = false): MemoryStore {
  const store = memoryStore();
  store.entries.set(`acesso-pessoa:${RELATIVE_EMAIL}`, { text: personId });
  if (isAdministrator) {
    store.entries.set(`access-administrator:${RELATIVE_EMAIL}`, { text: '{}' });
  }
  return store;
}

type SiteQuestion = { body?: JsonRecord; email?: string; method?: string };
