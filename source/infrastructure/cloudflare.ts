export type Environment = {
  ADMIN_TOKEN?: string;
  PALAVRA_DA_FAMILIA?: string;
  SUGESTOES: KeyValueStore;
};

export type KeyPage = { cursor?: string; keys: ReadonlyArray<StoredKey>; list_complete: boolean };

export type KeyValueStore = {
  delete: (key: string) => Promise<void>;
  get: (key: string) => Promise<string | null>;
  getWithMetadata: (key: string, type: 'stream') => Promise<StoredStream>;
  list: (options: ListOptions) => Promise<KeyPage>;
  put: (key: string, value: ReadableStream | string, options?: PutOptions) => Promise<void>;
};

export type ListOptions = { cursor?: string; prefix: string };

export type PutOptions = { expirationTtl?: number; metadata?: Readonly<Record<string, string>> };

type StoredKey = { name: string };

export type StoredStream = { metadata: unknown; value: ReadableStream | null };
