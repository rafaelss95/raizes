import type {
  Environment,
  KeyPage,
  KeyValueStore,
  ListOptions,
  StoredKey,
} from '#source/infrastructure/cloudflare';
import { logFailure } from '#source/infrastructure/failure-log';
import {
  cleanText,
  listIn,
  numberOf,
  parsedJson,
  valueAt,
} from '#source/infrastructure/json-values';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const CHANGE_ID_LENGTH = 40;
const REPEAT_WAIT_IN_MILLISECONDS = 60_000;
const SETTLING_TIME_IN_MILLISECONDS = 300_000;
const SUMMARY_LIFE_IN_MILLISECONDS = 21_600_000;
const TOO_MANY_WRITES_PATTERN = /too many requests/iu;
const personalPrefixes = [KeyPrefix.NOTIFICATION_MARK, KeyPrefix.RECOLLECTION_REPLY] as const;
const sharedPrefixes = [
  KeyPrefix.ACCESS,
  KeyPrefix.ADMINISTRATOR,
  KeyPrefix.PERSON_PHOTO,
  KeyPrefix.RESEARCH_FIND,
  KeyPrefix.SETTLED_TREE_ALERT,
  KeyPrefix.SITE_FAILURE,
  KeyPrefix.SUGGESTION,
  KeyPrefix.SUGGESTION_EVENT,
  KeyPrefix.TREE_CHANGE,
] as const;
const summarizedStores = new WeakMap<KeyValueStore, KeyValueStore>();

export function withKeySummaries(environment: Environment): Environment {
  const { SUGESTOES: store } = environment;
  const summarized = summarizedStores.get(store) ?? summarizedStore(environment);
  summarizedStores.set(store, summarized);
  return { ...environment, SUGESTOES: summarized };
}

async function announceChange(
  { SUGESTOES: store }: Environment,
  announcedTimes: Map<string, number>,
  key: string,
): Promise<void> {
  const prefix = summarizedPrefixOf(key);
  const now = Date.now();
  if (prefix == null || now - (announcedTimes.get(prefix) ?? 0) < REPEAT_WAIT_IN_MILLISECONDS) {
    return;
  }
  const change: Change = { changedAt: now, id: crypto.randomUUID() };
  try {
    await store.put(`${KeyPrefix.KEY_CHANGE}${prefix}`, JSON.stringify(change));
  } catch (error) {
    if (!isTooManyWrites(error)) {
      throw error;
    }
  }
  announcedTimes.set(prefix, now);
}

function isTooManyWrites(error: unknown): boolean {
  return error instanceof Error && TOO_MANY_WRITES_PATTERN.test(error.message);
}

async function keepSummary(
  { SUGESTOES: store }: Environment,
  prefix: string,
  summary: KeySummary,
): Promise<void> {
  try {
    await store.put(`${KeyPrefix.KEY_SUMMARY}${prefix}`, JSON.stringify(summary));
  } catch (error) {
    logFailure(error);
  }
}

function summarizedStore(environment: Environment): KeyValueStore {
  const { SUGESTOES: store } = environment;
  const announcedTimes = new Map<string, number>();
  return {
    delete: async (key): Promise<void> => {
      await announceChange(environment, announcedTimes, key);
      await store.delete(key);
    },
    get: store.get.bind(store),
    getWithMetadata: (key, type) => store.getWithMetadata(key, type),
    list: (options) => listedKeys(environment, options),
    put: async (key, value, options): Promise<void> => {
      await announceChange(environment, announcedTimes, key);
      await store.put(key, value, options);
    },
  };
}

async function listedKeys(environment: Environment, options: ListOptions): Promise<KeyPage> {
  const { prefix } = options;
  return summarizedPrefixOf(prefix) === prefix
    ? { keys: await summarizedKeys(environment, prefix), list_complete: true }
    : environment.SUGESTOES.list(options);
}

function readChange(text: string | null): Change {
  const change = parsedJson(text);
  return {
    changedAt: numberOf(valueAt(change, 'changedAt')),
    id: cleanText(valueAt(change, 'id'), CHANGE_ID_LENGTH),
  };
}

function storedKeyOf(entry: unknown): ReadonlyArray<StoredKey> {
  const metadata = valueAt(entry, 'metadata');
  const name = valueAt(entry, 'name');
  return typeof name === 'string' ? [metadata == null ? { name } : { metadata, name }] : [];
}

async function summarizedKeys(
  environment: Environment,
  prefix: string,
): Promise<ReadonlyArray<StoredKey>> {
  const changeKey = `${KeyPrefix.KEY_CHANGE}${prefix}`;
  const summaryKey = `${KeyPrefix.KEY_SUMMARY}${prefix}`;
  const texts = await environment.SUGESTOES.get([changeKey, summaryKey]);
  const change = readChange(texts.get(changeKey) ?? null);
  const summary = parsedJson(texts.get(summaryKey) ?? null);
  const now = Date.now();
  const isCurrent =
    valueAt(summary, 'changeId') === change.id &&
    now - numberOf(valueAt(summary, 'listedAt')) < SUMMARY_LIFE_IN_MILLISECONDS;
  if (isCurrent) {
    return listIn(valueAt(summary, 'keys')).flatMap((entry) => storedKeyOf(entry));
  }
  const keys = await storedKeys(environment, prefix);
  if (now - change.changedAt >= SETTLING_TIME_IN_MILLISECONDS) {
    await keepSummary(environment, prefix, { changeId: change.id, keys, listedAt: now });
  }
  return keys;
}

function summarizedPrefixOf(key: string): string | null {
  const shared = sharedPrefixes.find((prefix) => key.startsWith(prefix));
  const personal = personalPrefixes.find((prefix) => key.startsWith(prefix));
  if (shared != null || personal == null) {
    return shared ?? null;
  }
  const end = key.indexOf(':', personal.length);
  return end === -1 ? null : key.slice(0, end + 1);
}

type Change = { changedAt: number; id: string };

type KeySummary = { changeId: string; keys: ReadonlyArray<StoredKey>; listedAt: number };
