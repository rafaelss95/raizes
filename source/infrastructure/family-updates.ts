import type { NewsSubject } from '#source/infrastructure/access-rules';
import type { Environment } from '#source/infrastructure/cloudflare';
import { accessRules } from '#source/infrastructure/access-rules';
import { isOwner } from '#source/infrastructure/administrators';
import { branchReach } from '#source/infrastructure/branch-reach';
import { lockedIdsFor } from '#source/infrastructure/documents';
import { successResponse } from '#source/infrastructure/responses';

export async function listUpdates(environment: Environment, email: string): Promise<Response> {
  const [{ updates }, hears] = await Promise.all([
    accessRules(environment),
    newsReach(environment, email),
  ]);
  return successResponse({
    updates: updates.flatMap((news) => (hears(news) ? [news.update] : [])),
  });
}

export async function newsReach(environment: Environment, email: string): Promise<NewsReach> {
  if (isOwner(environment, email)) {
    return () => true;
  }
  const [{ isNear, peopleOf }, lockedIds] = await Promise.all([
    branchReach(environment, email),
    lockedIdsFor(environment, email),
  ]);
  return ({ documentId, people }) => {
    if (documentId != null && lockedIds.has(documentId)) {
      return false;
    }
    const everyone = [people, people.flatMap((id) => peopleOf(id))].flat();
    return people.length === 0 || everyone.some((id) => isNear(id));
  };
}

export type NewsReach = (subject: NewsSubject) => boolean;
