import type { CopyEntry } from '#source/infrastructure/backups/store-copy';
import type { BucketStore, Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { MissingCopyFileError } from '#source/errors/missing-copy-file-error';
import { RefusalError } from '#source/errors/refusal-error';
import { copyPath } from '#source/infrastructure/backups/bucket';
import { restoreName } from '#source/infrastructure/backups/copy-names';
import { metadataOf, storeCopy } from '#source/infrastructure/backups/store-copy';
import { logFailure } from '#source/infrastructure/failure-log';
import { HttpStatus } from '#source/infrastructure/http-status';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const MAXIMUM_CHANGE_COUNT = 250;

export async function restoreCopy(
  environment: Environment,
  bucket: BucketStore,
  name: string,
  now: Date,
): Promise<RestoreResult> {
  const wanted = await readCopy(bucket, name);
  if (wanted == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.backups.notFound);
  }
  const current = await storeCopy(environment, bucket, restoreName(now));
  if (current == null) {
    throw new RefusalError(HttpStatus.OUT_OF_SERVICE, copy.backups.tooManyFiles);
  }
  const steps = restoreSteps(environment, bucket, { current, wanted });
  let changedCount = 0;
  for (const step of steps.slice(0, MAXIMUM_CHANGE_COUNT)) {
    try {
      await step();
      changedCount += 1;
    } catch (error) {
      logFailure(error);
    }
  }
  return { changedCount, remainingCount: steps.length - changedCount };
}

async function readCopy(
  bucket: BucketStore,
  name: string,
): Promise<ReadonlyArray<CopyEntry> | null> {
  const stored = await bucket.get(copyPath(name));
  const entries = valueAt(parsedJson((await stored?.text()) ?? null), 'entries');
  return Array.isArray(entries)
    ? (entries as ReadonlyArray<unknown>).flatMap((entry) => copyEntries(entry))
    : null;
}

function copyEntries(entry: unknown): ReadonlyArray<CopyEntry> {
  const file = valueAt(entry, 'file');
  const key = valueAt(entry, 'key');
  const text = valueAt(entry, 'text');
  const metadata = metadataOf(valueAt(entry, 'metadata'));
  if (typeof key !== 'string') {
    return [];
  } else if (typeof file === 'string') {
    return [{ file, key, metadata }];
  }
  return typeof text === 'string' ? [{ key, metadata, text }] : [];
}

function contentOf(entry: CopyEntry): string {
  const { metadata } = entry;
  const fields = Object.keys(metadata)
    .toSorted()
    .map((name) => [name, metadata[name]]);
  return JSON.stringify([fields, 'text' in entry ? entry.text : null]);
}

function isReadMark({ key }: CopyEntry): boolean {
  return key.startsWith(KeyPrefix.NOTIFICATION_MARK);
}

async function putBack(
  environment: Environment,
  bucket: BucketStore,
  entry: CopyEntry,
): Promise<void> {
  const { key, metadata } = entry;
  const options = Object.keys(metadata).length === 0 ? {} : { metadata };
  if ('text' in entry) {
    await environment.SUGESTOES.put(key, entry.text, options);
    return;
  }
  const file = await bucket.get(entry.file);
  if (file == null) {
    throw new MissingCopyFileError();
  }
  await environment.SUGESTOES.put(key, await file.arrayBuffer(), options);
}

function restoreSteps(
  environment: Environment,
  bucket: BucketStore,
  { current, wanted }: CopyPair,
): ReadonlyArray<() => Promise<void>> {
  const contents = new Map(current.map((entry) => [entry.key, contentOf(entry)]));
  const changed = wanted
    .filter((entry) => contents.get(entry.key) !== contentOf(entry))
    .toSorted((one, other) => Number(isReadMark(one)) - Number(isReadMark(other)));
  const wantedKeys = new Set(wanted.map(({ key }) => key));
  const extra = current.filter(({ key }) => !wantedKeys.has(key));
  return [
    changed.map((entry) => (): Promise<void> => putBack(environment, bucket, entry)),
    extra.map(
      ({ key }) =>
        (): Promise<void> =>
          environment.SUGESTOES.delete(key),
    ),
  ].flat();
}

type CopyPair = { current: ReadonlyArray<CopyEntry>; wanted: ReadonlyArray<CopyEntry> };

export type RestoreResult = { changedCount: number; remainingCount: number };
