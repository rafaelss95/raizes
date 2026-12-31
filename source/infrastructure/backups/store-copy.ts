import type { BucketStore, Environment, StoredKey } from '#source/infrastructure/cloudflare';
import { bucketObjects, copyPath, FILES_FOLDER } from '#source/infrastructure/backups/bucket';
import { monthOf } from '#source/infrastructure/backups/copy-names';
import { BackupRule, backupRuleOf } from '#source/infrastructure/backups/key-rules';
import { isRecord, valueAt } from '#source/infrastructure/json-values';
import { storedKeys } from '#source/infrastructure/stored-keys';

const MAXIMUM_NEW_FILE_COUNT = 200;
const TEXT_GROUP_LENGTH = 100;

export async function storeCopy(
  environment: Environment,
  bucket: BucketStore,
  name: string,
): Promise<ReadonlyArray<CopyEntry> | null> {
  const keys = await storedKeys(environment, '');
  const files = await fileEntries(environment, bucket, {
    folder: `${FILES_FOLDER}${monthOf(name)}/`,
    keys: keys.filter((key) => backupRuleOf(key.name) === BackupRule.FILE),
  });
  if (files == null) {
    return null;
  }
  const texts = await textEntries(
    environment,
    keys.filter((key) => backupRuleOf(key.name) === BackupRule.TEXT),
  );
  const entries = [texts, files].flat();
  await bucket.put(copyPath(name), JSON.stringify({ entries }));
  return entries;
}

export function metadataOf(value: unknown): EntryMetadata {
  return Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).flatMap(([key, text]) =>
      typeof text === 'string' ? [[key, text]] : [],
    ),
  );
}

async function fileEntries(
  environment: Environment,
  bucket: BucketStore,
  { folder, keys }: FileGroup,
): Promise<ReadonlyArray<CopyEntry> | null> {
  const objects = await bucketObjects(bucket, folder);
  const kept = new Set(objects.map(({ key }) => key));
  const entries: CopyEntry[] = [];
  let newCount = 0;
  for (const { metadata: listed, name } of keys) {
    const known = metadataOf(listed);
    const knownPath = filePath(folder, name, known);
    if (kept.has(knownPath)) {
      entries.push({ file: knownPath, key: name, metadata: known });
      continue;
    }
    if (newCount === MAXIMUM_NEW_FILE_COUNT) {
      return null;
    }
    newCount += 1;
    const stored = await environment.SUGESTOES.getWithMetadata(name, 'stream');
    if (stored.value == null) {
      continue;
    }
    const metadata = metadataOf(stored.metadata);
    const file = filePath(folder, name, metadata);
    await bucket.put(file, await new Response(stored.value).arrayBuffer());
    entries.push({ file, key: name, metadata });
  }
  return entries;
}

function filePath(folder: string, key: string, metadata: EntryMetadata): string {
  const version = valueAt(metadata, 'version');
  return `${folder}${encodeURIComponent(key)}${typeof version === 'string' ? `/${encodeURIComponent(version)}` : ''}`;
}

async function textEntries(
  environment: Environment,
  keys: ReadonlyArray<StoredKey>,
): Promise<ReadonlyArray<CopyEntry>> {
  const entries: CopyEntry[] = [];
  for (let start = 0; start < keys.length; start += TEXT_GROUP_LENGTH) {
    const group = keys.slice(start, start + TEXT_GROUP_LENGTH);
    const texts = await environment.SUGESTOES.get(group.map(({ name }) => name));
    for (const { metadata, name } of group) {
      const text = texts.get(name);
      if (text != null) {
        entries.push({ key: name, metadata: metadataOf(metadata), text });
      }
    }
  }
  return entries;
}

export type CopyEntry = FileEntry | TextEntry;

type EntryKey = { key: string; metadata: EntryMetadata };

type EntryMetadata = Readonly<Record<string, string>>;

type FileEntry = EntryKey & KeptFile;

type FileGroup = { folder: string; keys: ReadonlyArray<StoredKey> };

type KeptFile = { file: string };

type KeptText = { text: string };

type TextEntry = EntryKey & KeptText;
