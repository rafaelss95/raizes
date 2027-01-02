import type { CalendarDate } from '#source/client/calendar/calendar-dates';
import type { Environment } from '#source/infrastructure/cloudflare';
import { birthdayDates, memoryDates } from '#source/client/calendar/calendar-dates';
import { familyOrNull } from '#source/client/family/family-file';
import { setFamily } from '#source/client/family/family-store';
import { changedFamily } from '#source/client/tree-changes/changed-family';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { isGuestProfile } from '#source/infrastructure/access-profile';
import { builtText, CALENDAR_FAMILY_FILE } from '#source/infrastructure/access-rules';
import { calendarFile } from '#source/infrastructure/calendar-file';
import { linkWithToken } from '#source/infrastructure/calendar-links';
import { logFailure } from '#source/infrastructure/failure-log';
import { HttpStatus } from '#source/infrastructure/http-status';
import { isAccessConfigured } from '#source/infrastructure/identity';
import { accessProfileOf } from '#source/infrastructure/stored-profiles';
import { activeTreeChanges } from '#source/infrastructure/stored-tree-changes';
import { CALENDAR_TOKEN_NAME } from '#source/infrastructure/wire-format';

const closedHeaders = {
  'cache-control': 'private, no-store',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, nofollow',
};
const readMethods = new Set(['GET', 'HEAD']);

export async function sendCalendar(environment: Environment, request: Request): Promise<Response> {
  try {
    const hasMemories = await openMemories(environment, request);
    if (hasMemories == null) {
      return new Response(null, { headers: closedHeaders, status: HttpStatus.NOT_FOUND });
    }
    const file = await calendarFile(await familyDates(environment, hasMemories), new Date());
    return new Response(request.method === 'HEAD' ? null : file, {
      headers: { ...closedHeaders, 'content-type': 'text/calendar; charset=utf-8' },
    });
  } catch (error) {
    logFailure(error);
    return new Response(null, { headers: closedHeaders, status: HttpStatus.OUT_OF_SERVICE });
  }
}

async function familyDates(
  environment: Environment,
  hasMemories: boolean,
): Promise<ReadonlyArray<CalendarDate>> {
  const [text, changes] = await Promise.all([
    builtText(environment, CALENDAR_FAMILY_FILE),
    activeTreeChanges(environment),
  ]);
  const built = familyOrNull(text ?? '');
  if (built == null) {
    throw new UnreadableFamilyError();
  }
  setFamily(changedFamily(built, changes));
  return [birthdayDates(), hasMemories ? memoryDates() : []].flat();
}

async function openMemories(environment: Environment, request: Request): Promise<boolean | null> {
  const token = new URL(request.url).searchParams.get(CALENDAR_TOKEN_NAME) ?? '';
  if (!readMethods.has(request.method) || !isAccessConfigured(environment)) {
    return null;
  }
  const link = await linkWithToken(environment, token);
  const profile = link == null ? null : await accessProfileOf(environment, link.email);
  return link == null || profile == null || isGuestProfile(profile) ? null : link.hasMemories;
}
