import type { Environment } from '#source/infrastructure/cloudflare';
import { TREE_CHANGE_UPDATE_PREFIX } from '#source/client/tree-changes/changed-family';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { activeTreeChanges } from '#source/infrastructure/stored-tree-changes';

const FIELD_LENGTH = 300;
export const TREE_NEWS_FILE = 'email-news.json';

export async function treeNews(environment: Environment): Promise<ReadonlyArray<TreeNews>> {
  const news = await Promise.all([builtNews(environment), changeNews(environment)]);
  return news.flat();
}

async function builtNews(environment: Environment): Promise<ReadonlyArray<TreeNews>> {
  const address = new URL(TREE_NEWS_FILE, environment.SITE_ADDRESS);
  const response = await environment.ASSETS.fetch(new Request(address));
  const entries = response.ok ? parsedJson(await response.text()) : null;
  return Array.isArray(entries) ? entries.flatMap((entry) => newsFrom(entry)) : [];
}

async function changeNews(environment: Environment): Promise<ReadonlyArray<TreeNews>> {
  const changes = await activeTreeChanges(environment);
  return changes.map(({ authorId, createdAt, email, id }) => ({
    authorEmail: email,
    authorId,
    createdAt,
    id: `${TREE_CHANGE_UPDATE_PREFIX}${id}`,
    title: null,
  }));
}

function newsFrom(entry: unknown): ReadonlyArray<TreeNews> {
  const createdAt = textOrNull(entry, 'createdAt');
  const id = textOrNull(entry, 'id');
  return isRecord(entry) && createdAt != null && id != null
    ? [
        {
          authorEmail: null,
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
  authorEmail: string | null;
  authorId: string | null;
  createdAt: string;
  id: string;
  title: string | null;
};
