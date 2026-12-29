import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import type { SuggestionEvent } from '#source/infrastructure/suggestion-events';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, isRecord, parsedJson } from '#source/infrastructure/json-values';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { lastStatus, storedSuggestionEvents } from '#source/infrastructure/suggestion-events';
import { KeyPrefix, wireFields } from '#source/infrastructure/wire-format';

const STATUS_LENGTH = 20;

export async function foundSuggestion(
  environment: Environment,
  id: string,
): Promise<StoredSuggestion> {
  const suggestions = await storedSuggestions(environment);
  const found = suggestions.find(({ suggestion }) => suggestion[wireFields.id] === id);
  if (found == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.suggestionNotFound);
  }
  return found;
}

export function isSentBy({ suggestion }: StoredSuggestion, email: string): boolean {
  return suggestion[wireFields.senderEmail] === email;
}

export async function storedSuggestions(
  environment: Environment,
): Promise<ReadonlyArray<StoredSuggestion>> {
  const [keys, eventsBySuggestion] = await Promise.all([
    storedKeys(environment, KeyPrefix.SUGGESTION),
    storedSuggestionEvents(environment),
  ]);
  const records = await Promise.all(
    keys.map(async ({ name }) => ({
      key: name,
      suggestion: parsedJson(await environment.SUGESTOES.get(name)),
    })),
  );
  return records
    .flatMap(({ key, suggestion }) =>
      isRecord(suggestion) && Boolean(suggestion[wireFields.id])
        ? [
            {
              events: eventsBySuggestion.get(String(suggestion[wireFields.id])) ?? [],
              key,
              suggestion,
            },
          ]
        : [],
    )
    .toSorted((one, other) =>
      String(other.suggestion[wireFields.createdAt]).localeCompare(
        String(one.suggestion[wireFields.createdAt]),
      ),
    );
}

export function withEvents({ events, suggestion }: SuggestionContent): JsonRecord {
  const storedStatus = cleanText(suggestion[wireFields.status], STATUS_LENGTH);
  return {
    ...suggestion,
    [wireFields.events]: events,
    [wireFields.status]: lastStatus(events, storedStatus),
  };
}

export type StoredSuggestion = SuggestionContent & SuggestionKey;

type SuggestionContent = { events: ReadonlyArray<SuggestionEvent>; suggestion: JsonRecord };

type SuggestionKey = { key: string };
