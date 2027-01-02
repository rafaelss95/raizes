import type { CalendarLink } from '#source/infrastructure/calendar-links';
import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import {
  calendarLinkOf,
  newCalendarLink,
  storeCalendarLink,
} from '#source/infrastructure/calendar-links';
import { HttpStatus } from '#source/infrastructure/http-status';
import { valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { CALENDAR_PATH, CALENDAR_TOKEN_NAME } from '#source/infrastructure/wire-format';

export function handleCalendarLink(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  switch (request.method) {
    case 'PATCH':
      return changeCalendarLink(environment, request, email);
    case 'POST':
      return showCalendarLink(environment, email);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

async function changeCalendarLink(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  const hasMemories = valueAt(await sentBody(request), 'hasMemories');
  if (typeof hasMemories !== 'boolean') {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const link = await calendarLinkOf(environment, email);
  if (link == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
  }
  const changed = { ...link, hasMemories };
  await storeCalendarLink(environment, changed);
  return linkResponse(changed);
}

async function showCalendarLink(environment: Environment, email: string): Promise<Response> {
  const known = await calendarLinkOf(environment, email);
  if (known != null) {
    return linkResponse(known);
  }
  const link = newCalendarLink(email);
  await storeCalendarLink(environment, link);
  return linkResponse(link);
}

function linkResponse({ hasMemories, token }: CalendarLink): Response {
  return successResponse({ hasMemories, path: `${CALENDAR_PATH}?${CALENDAR_TOKEN_NAME}=${token}` });
}
