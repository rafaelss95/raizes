import type {
  KeyPage,
  KeyValueStore,
  ListOptions,
  PutOptions,
  StoredStream,
} from '#source/infrastructure/cloudflare';

const PAGE_LENGTH = 2;

export function memoryStore(): MemoryStore {
  const entries = new Map<string, StoredEntry>([['acesso:relative@example.test', { text: '{}' }]]);
  return {
    delete: async (key: string): Promise<void> => {
      await Promise.resolve();
      entries.delete(key);
    },
    entries,
    get: async (key: string): Promise<string | null> => {
      await Promise.resolve();
      return entries.get(key)?.text ?? null;
    },
    getWithMetadata: async (key: string): Promise<StoredStream> => {
      await Promise.resolve();
      const entry = entries.get(key);
      return entry == null
        ? { metadata: null, value: null }
        : {
            metadata: entry.options?.metadata ?? null,
            value: new Response(entry.bytes ?? entry.text).body,
          };
    },
    list: async ({ cursor, prefix }: ListOptions): Promise<KeyPage> => {
      await Promise.resolve();
      const names = [...entries.keys()].filter((key) => key.startsWith(prefix)).toSorted();
      const start = cursor == null ? 0 : names.indexOf(cursor) + 1;
      const keys = names.slice(start, start + PAGE_LENGTH).map((name) => {
        const metadata = entries.get(name)?.options?.metadata;
        return metadata == null ? { name } : { metadata, name };
      });
      const last = keys.at(-1)?.name;
      return start + PAGE_LENGTH >= names.length || last == null
        ? { keys, list_complete: true }
        : { cursor: last, keys, list_complete: false };
    },
    put: async (
      key: string,
      value: ArrayBuffer | ReadableStream | string,
      options?: PutOptions,
    ): Promise<void> => {
      const bytes = await new Response(value).arrayBuffer();
      const text = new TextDecoder().decode(bytes);
      entries.set(key, options == null ? { text } : { bytes, options, text });
    },
  };
}

type MemoryEntries = { entries: Map<string, StoredEntry> };

export type MemoryStore = KeyValueStore & MemoryEntries;

type StoredEntry = { bytes?: ArrayBuffer; options?: PutOptions; text: string };
