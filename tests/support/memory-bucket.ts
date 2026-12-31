import type { BucketPage, BucketStore, ListOptions } from '#source/infrastructure/cloudflare';

const PAGE_LENGTH = 2;

export function memoryBucket(): MemoryBucket {
  const files = new Map<string, KeptObject>();
  return {
    delete: async (keys: ReadonlyArray<string>): Promise<void> => {
      await Promise.resolve();
      for (const key of keys) {
        files.delete(key);
      }
    },
    files,
    get: async (key: string): ReturnType<BucketStore['get']> => {
      await Promise.resolve();
      const file = files.get(key);
      return file == null ? null : new Response(file.bytes);
    },
    list: async ({ cursor, prefix }: ListOptions): Promise<BucketPage> => {
      await Promise.resolve();
      const keys = [...files.keys()].filter((key) => key.startsWith(prefix)).toSorted();
      const start = Number(cursor ?? 0);
      const end = start + PAGE_LENGTH;
      const objects = keys
        .slice(start, end)
        .map((key) => ({ key, uploaded: files.get(key)?.uploaded ?? new Date() }));
      return end < keys.length
        ? { cursor: String(end), objects, truncated: true }
        : { objects, truncated: false };
    },
    put: async (key: string, value: ArrayBuffer | string): Promise<void> => {
      files.set(key, { bytes: await new Response(value).arrayBuffer(), uploaded: new Date() });
    },
  };
}

type KeptObject = { bytes: ArrayBuffer; uploaded: Date };

type KeptObjects = { files: Map<string, KeptObject> };

export type MemoryBucket = BucketStore & KeptObjects;
