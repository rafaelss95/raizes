import type { MemoryBucket } from '#tests/support/memory-bucket';
import type { MemoryStore } from '#tests/support/memory-store';
import { metadataOf } from '#source/infrastructure/backups/store-copy';
import { KeyPrefix } from '#source/infrastructure/wire-format';
import { memoryBucket } from '#tests/support/memory-bucket';
import { memoryStore } from '#tests/support/memory-store';

const LAST_BYTE = 255;
export const photoBytes = Uint8Array.from([LAST_BYTE, 0, LAST_BYTE - 1]);
export const PHOTO_KEY = 'person-photo:aunt';

export async function backupSite(): Promise<BackupSite> {
  const bucket = memoryBucket();
  const store = { ...memoryStore(), bucket };
  await store.put(PHOTO_KEY, photoBytes.buffer, { metadata: { version: 'one' } });
  await store.put('anexo:letter', 'a letter', { metadata: { nome: 'letter.pdf' } });
  await store.put('tree-change:first', '{"id":"first"}');
  await store.put('tree-changes', '{"entries":[]}');
  await store.put('notification-mark:relative@example.test:now:id', '', {
    metadata: { flag: 'read' },
  });
  await store.put('access-visit:relative@example.test', '{}');
  await store.put('rl:relative', '1', { expirationTtl: 1200 });
  await store.put('guest-family:digest', '{}', { expirationTtl: 1200 });
  return { bucket, store };
}

export async function storedContents(store: MemoryStore): Promise<ReadonlyMap<string, unknown>> {
  const contents = new Map<string, unknown>();
  const keys = [...store.entries.keys()].filter((key) => !isKeptByList(key));
  for (const key of keys.toSorted()) {
    const { metadata, value } = await store.getWithMetadata(key, 'stream');
    const bytes = await new Response(value).arrayBuffer();
    contents.set(key, { bytes: [...new Uint8Array(bytes)], metadata: metadataOf(metadata) });
  }
  return contents;
}

function isKeptByList(key: string): boolean {
  return key.startsWith(KeyPrefix.KEY_CHANGE) || key.startsWith(KeyPrefix.KEY_SUMMARY);
}

type BackupSite = { bucket: MemoryBucket; store: BackupStore };

type BackupStore = MemoryStore & StoreBucket;

type StoreBucket = { bucket: MemoryBucket };
