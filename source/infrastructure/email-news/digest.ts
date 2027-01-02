import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { FamilyMember } from '#source/infrastructure/access-emails';
import type { FamilyNews } from '#source/infrastructure/email-news/family-news';
import type { TreeNews } from '#source/infrastructure/email-news/tree-news';
import type { StoredNotification } from '#source/infrastructure/notifications';
import { notificationsFor } from '#source/infrastructure/notifications';

const NEWS_AGE_IN_MILLISECONDS = 2_592_000_000;

export function digestFor(
  { administrator, email, hears, personId }: FamilyMember,
  { suggestions, treeItems }: FamilyNews,
  knownIds: ReadonlySet<string>,
): Digest {
  const isOwn = ({ authorEmail, authorId }: TreeNews): boolean =>
    authorEmail === email || (authorId != null && authorId === personId);
  const isNews = ({ createdAt, id }: NewsMoment): boolean =>
    isRecent(createdAt) && !knownIds.has(id);
  return {
    suggestions: notificationsFor(suggestions, email, administrator).filter((news) => isNews(news)),
    treeItems: treeItems.filter((news) => isNews(news) && hears(news) && !isOwn(news)),
  };
}

export function digestIds({ suggestions, treeItems }: Digest): ReadonlyArray<string> {
  return [suggestions, treeItems].flat().map(({ id }) => id);
}

function isRecent(createdAt: string): boolean {
  const moment = instantOrNull(createdAt)?.getTime();
  return moment != null && Date.now() - moment < NEWS_AGE_IN_MILLISECONDS;
}

export type Digest = {
  suggestions: ReadonlyArray<StoredNotification>;
  treeItems: ReadonlyArray<TreeNews>;
};

type NewsMoment = { createdAt: string; id: string };
