import type { Environment } from '#source/infrastructure/cloudflare';
import type { FailureWords } from '#source/infrastructure/failure-words';
import { digestOf } from '#source/infrastructure/access';
import { numberOf, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { FailureOrigin, KeyPrefix } from '#source/infrastructure/wire-format';

const DAY_LENGTH = 10;
const ID_LENGTH = 16;
const MAXIMUM_LISTED_COUNT = 100;
const SENDER_LENGTH = 12;
const SERVER_SENDER = 'server';
const TOTAL_DAILY_COUNT = 80;
const dailyCounts = { [FailureOrigin.PAGE]: 10, [FailureOrigin.SERVER]: 20 } satisfies Record<
  FailureOrigin,
  number
>;

export async function forgetFailure(environment: Environment, id: string): Promise<void> {
  await environment.SUGESTOES.delete(failureKey(id));
}

export async function storeFailure(
  environment: Environment,
  failure: SeenFailure,
  sender = SERVER_SENDER,
): Promise<boolean> {
  if (!(await takePlaceOfDay(environment, failure.origin, sender))) {
    return false;
  }
  const { message, name, origin, places } = failure;
  const digest = await digestOf([origin, name, message, ...places.slice(0, 1)].join('|'));
  const id = digest.slice(0, ID_LENGTH);
  const { metadata } = await environment.SUGESTOES.getWithMetadata(failureKey(id), 'stream');
  const known = recordIn(metadata);
  const now = new Date().toISOString();
  const record: SiteFailure = {
    ...failure,
    count: (known?.count ?? 0) + 1,
    firstAt: known?.firstAt ?? now,
    id,
    lastAt: now,
  };
  await environment.SUGESTOES.put(failureKey(id), '', {
    expirationTtl: 2_592_000,
    metadata: { record: JSON.stringify(record) },
  });
  return true;
}

export async function storedFailures(
  environment: Environment,
): Promise<ReadonlyArray<SiteFailure>> {
  const keys = await storedKeys(environment, KeyPrefix.SITE_FAILURE);
  return keys
    .flatMap(({ metadata }) => recordIn(metadata) ?? [])
    .toSorted((one, other) => other.lastAt.localeCompare(one.lastAt))
    .slice(0, MAXIMUM_LISTED_COUNT);
}

function failureKey(id: string): string {
  return `${KeyPrefix.SITE_FAILURE}${id}`;
}

function isRecordOfFailure(value: unknown): value is SiteFailure {
  return typeof valueAt(value, 'id') === 'string' && typeof valueAt(value, 'lastAt') === 'string';
}

function recordIn(metadata: unknown): SiteFailure | null {
  const text = valueAt(metadata, 'record');
  const record = typeof text === 'string' ? parsedJson(text) : null;
  return isRecordOfFailure(record) ? record : null;
}

async function takePlaceOfDay(
  environment: Environment,
  origin: FailureOrigin,
  sender: string,
): Promise<boolean> {
  const day = new Date().toISOString().slice(0, DAY_LENGTH);
  const key = `${KeyPrefix.SITE_FAILURE_LIMIT}${day}`;
  const senderDigest = await digestOf(`${day}|${sender}`);
  const digest = senderDigest.slice(0, SENDER_LENGTH);
  const stored = Object.entries(parsedJson(await environment.SUGESTOES.get(key)) ?? {});
  const counts = new Map<string, number>(stored.map(([name, count]) => [name, numberOf(count)]));
  const own = counts.get(digest) ?? 0;
  let total = 0;
  for (const count of counts.values()) {
    total += count;
  }
  if (own >= dailyCounts[origin] || total >= TOTAL_DAILY_COUNT) {
    return false;
  }
  counts.set(digest, own + 1);
  await environment.SUGESTOES.put(key, JSON.stringify(Object.fromEntries(counts)), {
    expirationTtl: 172_800,
  });
  return true;
}

type FailurePlace = { device: string; origin: FailureOrigin; screen: string; version: string };

type FailureTimes = { count: number; firstAt: string; id: string; lastAt: string };

export type SeenFailure = FailurePlace & FailureWords;

export type SiteFailure = FailureTimes & SeenFailure;
