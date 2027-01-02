import type { ApiAnswer } from '#source/client/app/api-client';
import { callApi, jsonOptions, textOrNull } from '#source/client/app/api-client';
import { apiTexts } from '#source/client/texts/api-texts';
import { valueAt } from '#source/infrastructure/json-values';
import { CALENDAR_LINK_PATH } from '#source/infrastructure/wire-format';

export async function loadCalendarLink(): Promise<CalendarAnswer> {
  return answerFrom(await callApi(CALENDAR_LINK_PATH, jsonOptions('POST', {})));
}

export async function saveMemories(hasMemories: boolean): Promise<CalendarAnswer> {
  return answerFrom(await callApi(CALENDAR_LINK_PATH, jsonOptions('PATCH', { hasMemories })));
}

function answerFrom({ body, failure }: ApiAnswer): CalendarAnswer {
  const path = textOrNull(valueAt(body, 'path'));
  return path == null
    ? { failure: failure ?? apiTexts.failure, link: null }
    : { failure: null, link: { hasMemories: valueAt(body, 'hasMemories') === true, path } };
}

type CalendarAnswer = { failure: string | null; link: CalendarLink | null };

export type CalendarLink = { hasMemories: boolean; path: string };
