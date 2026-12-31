import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { familyNews } from '#source/infrastructure/email-news/family-news';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isOwner } from '#source/infrastructure/owners';
import { successResponse } from '#source/infrastructure/responses';
import { weekSummary } from '#source/infrastructure/week-summary/week-summary';

export async function showWeekSummary(environment: Environment, email: string): Promise<Response> {
  if (!isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.UNAUTHORIZED, copy.text.unauthorized);
  }
  const summary = await weekSummary(environment, await familyNews(environment));
  const { added, broken, strange, waiting, week } = summary;
  return successResponse({
    addedIds: added.map(({ id }) => id),
    broken,
    end: week.end.toISOString(),
    start: week.start.toISOString(),
    strange,
    waiting,
  });
}
