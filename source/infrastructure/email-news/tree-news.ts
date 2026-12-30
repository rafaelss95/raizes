import type { Environment } from '#source/infrastructure/cloudflare';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';

const FIELD_LENGTH = 300;
export const TREE_NEWS_FILE = 'email-news.json';

export async function treeNews(environment: Environment): Promise<ReadonlyArray<TreeNews>> {
  const address = new URL(TREE_NEWS_FILE, environment.SITE_ADDRESS);
  const response = await environment.ASSETS.fetch(new Request(address));
  const entries = response.ok ? parsedJson(await response.text()) : null;
  return Array.isArray(entries) ? entries.flatMap((entry) => newsFrom(entry)) : [];
}

function newsFrom(entry: unknown): ReadonlyArray<TreeNews> {
  const createdAt = textOrNull(entry, 'createdAt');
  const id = textOrNull(entry, 'id');
  return isRecord(entry) && createdAt != null && id != null
    ? [
        {
          authorId: textOrNull(entry, 'authorId'),
          createdAt,
          id,
          title: textOrNull(entry, 'title'),
        },
      ]
    : [];
}

function textOrNull(entry: unknown, key: string): string | null {
  const value = valueAt(entry, key);
  return typeof value === 'string' && value.length > 0 ? value.slice(0, FIELD_LENGTH) : null;
}

export type TreeNews = {
  authorId: string | null;
  createdAt: string;
  id: string;
  title: string | null;
};
