import type { Environment } from '#source/infrastructure/cloudflare';
import type { TreeNews } from '#source/infrastructure/email-news/tree-news';
import type { StoredSuggestion } from '#source/infrastructure/stored-suggestions';
import { treeNews } from '#source/infrastructure/email-news/tree-news';
import { storedSuggestions } from '#source/infrastructure/stored-suggestions';

export async function familyNews(environment: Environment): Promise<FamilyNews> {
  const [suggestions, treeItems] = await Promise.all([
    storedSuggestions(environment),
    treeNews(environment),
  ]);
  return { suggestions, treeItems };
}

export type FamilyNews = {
  suggestions: ReadonlyArray<StoredSuggestion>;
  treeItems: ReadonlyArray<TreeNews>;
};
