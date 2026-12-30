import type { Environment } from '#source/infrastructure/cloudflare';
import type { MemoryStore } from '#tests/support/memory-store';
import { environmentFor } from '#tests/support/worker-calls';

const MAIL_PASSWORD = 'abcd efgh';
const MAIL_SENDER = 'tree@example.test';
export const OPEN_TITLE = 'A new record';

export function mailEnvironment(
  store: MemoryStore,
  email: string,
  news: unknown = recentNews(),
): Environment {
  return {
    ...environmentFor(store, email),
    ASSETS: { fetch: () => Promise.resolve(Response.json(news)) },
    EMAIL_APP_PASSWORD: MAIL_PASSWORD,
    EMAIL_SENDER: MAIL_SENDER,
    SITE_ADDRESS: 'https://tree.example.test',
  };
}

export function recentNews(): ReadonlyArray<object> {
  const createdAt = new Date().toISOString();
  return [
    { createdAt, id: 'record', title: OPEN_TITLE },
    { authorId: 'aunt', createdAt, id: 'closed', title: null },
  ];
}
