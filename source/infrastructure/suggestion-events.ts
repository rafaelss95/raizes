import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Environment } from '#source/infrastructure/cloudflare';
import { cleanText, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { storedKeys } from '#source/infrastructure/stored-keys';
import {
  KeyPrefix,
  SuggestionEventKind,
  suggestionEventKindOrNull,
  SuggestionStatus,
  suggestionStatusOrNull,
} from '#source/infrastructure/wire-format';

const FIELD_LENGTH = 254;
export const MAXIMUM_NOTE_LENGTH = 1000;

export async function deleteSuggestionEvents(
  environment: Environment,
  suggestionId: string,
): Promise<void> {
  const keys = await storedKeys(environment, eventPrefix(suggestionId));
  await Promise.all(keys.map(({ name }) => environment.SUGESTOES.delete(name)));
}

export function lastStatus(
  events: ReadonlyArray<SuggestionEvent>,
  storedStatus: string,
): SuggestionStatus {
  const last = events.at(-1);
  if (last == null) {
    return suggestionStatusOrNull(storedStatus) ?? SuggestionStatus.PENDING;
  }
  switch (last.kind) {
    case SuggestionEventKind.ADDED:
      return SuggestionStatus.ADDED;
    case SuggestionEventKind.APPROVED:
      return SuggestionStatus.APPROVED;
    case SuggestionEventKind.QUESTION:
      return SuggestionStatus.WAITING;
    case SuggestionEventKind.REFUSED:
      return SuggestionStatus.REFUSED;
    case SuggestionEventKind.REOPENED:
    case SuggestionEventKind.REPLY:
      return SuggestionStatus.PENDING;
  }
}

export async function storeSuggestionEvent(
  environment: Environment,
  event: NewSuggestionEvent,
  earlierEvents: ReadonlyArray<SuggestionEvent>,
): Promise<SuggestionEvent> {
  const lastMoment = instantOrNull(earlierEvents.at(-1)?.createdAt ?? '')?.getTime() ?? 0;
  const createdAt = new Date(Math.max(Date.now(), lastMoment + 1)).toISOString();
  const stored = { ...event, createdAt, id: crypto.randomUUID() };
  await environment.SUGESTOES.put(
    `${eventPrefix(event.suggestionId)}${createdAt}:${stored.id}`,
    JSON.stringify(stored),
  );
  return stored;
}

export async function storedSuggestionEvents(
  environment: Environment,
): Promise<ReadonlyMap<string, ReadonlyArray<SuggestionEvent>>> {
  const keys = await storedKeys(environment, KeyPrefix.SUGGESTION_EVENT);
  const texts = await Promise.all(keys.map(({ name }) => environment.SUGESTOES.get(name)));
  const eventsBySuggestion = new Map<string, SuggestionEvent[]>();
  for (const text of texts) {
    const event = suggestionEventOrNull(parsedJson(text));
    if (event == null) {
      continue;
    }
    const events = eventsBySuggestion.get(event.suggestionId) ?? [];
    events.push(event);
    eventsBySuggestion.set(event.suggestionId, events);
  }
  return eventsBySuggestion;
}

function eventPrefix(suggestionId: string): string {
  return `${KeyPrefix.SUGGESTION_EVENT}${suggestionId}:`;
}

function suggestionEventOrNull(value: unknown): SuggestionEvent | null {
  const kind = suggestionEventKindOrNull(cleanText(valueAt(value, 'kind'), FIELD_LENGTH));
  return kind == null
    ? null
    : {
        createdAt: cleanText(valueAt(value, 'createdAt'), FIELD_LENGTH),
        email: cleanText(valueAt(value, 'email'), FIELD_LENGTH),
        id: cleanText(valueAt(value, 'id'), FIELD_LENGTH),
        kind,
        message: cleanText(valueAt(value, 'message'), MAXIMUM_NOTE_LENGTH),
        suggestionId: cleanText(valueAt(value, 'suggestionId'), FIELD_LENGTH),
      };
}

type EventFields = { createdAt: string; id: string };

export type NewSuggestionEvent = {
  email: string;
  kind: SuggestionEventKind;
  message: string;
  suggestionId: string;
};

export type SuggestionEvent = EventFields & NewSuggestionEvent;
