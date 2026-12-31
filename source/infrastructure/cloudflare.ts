type AssetServer = { fetch: (request: Request) => Promise<Response> };

type BucketObject = { key: string; uploaded: Date };

export type BucketPage = {
  cursor?: string;
  objects: ReadonlyArray<BucketObject>;
  truncated: boolean;
};

export type BucketStore = {
  delete: (keys: ReadonlyArray<string>) => Promise<void>;
  get: (key: string) => Promise<StoredFile | null>;
  list: (options: ListOptions) => Promise<BucketPage>;
  put: (key: string, value: ArrayBuffer | string) => Promise<unknown>;
};

export type Environment = {
  ACCESS_ADMINISTRATORS?: string;
  ACCESS_AUDIENCE?: string;
  ACCESS_TEAM_DOMAIN?: string;
  ADMIN_TOKEN?: string;
  ASSETS: AssetServer;
  AUTHENTICATION_MODE?: string;
  BACKUPS?: BucketStore;
  DEVELOPMENT_EMAIL?: string;
  EMAIL_APP_PASSWORD?: string;
  EMAIL_SENDER?: string;
  SITE_ADDRESS?: string;
  SUGESTOES: KeyValueStore;
};

export type KeyPage = { cursor?: string; keys: ReadonlyArray<StoredKey>; list_complete: boolean };

export type KeyValueStore = {
  delete: (key: string) => Promise<void>;
  get: ReadText & ReadTexts;
  getWithMetadata: (key: string, type: 'stream') => Promise<StoredStream>;
  list: (options: ListOptions) => Promise<KeyPage>;
  put: (
    key: string,
    value: ArrayBuffer | ReadableStream | string,
    options?: PutOptions,
  ) => Promise<void>;
};

export type ListOptions = { cursor?: string; prefix: string };

export type PutOptions = { expirationTtl?: number; metadata?: Readonly<Record<string, string>> };

type ReadText = (key: string) => Promise<string | null>;

type ReadTexts = (keys: ReadonlyArray<string>) => Promise<ReadonlyMap<string, string | null>>;

type StoredFile = { arrayBuffer: () => Promise<ArrayBuffer>; text: () => Promise<string> };

export type StoredKey = { metadata?: unknown; name: string };

export type StoredStream = { metadata: unknown; value: ReadableStream | null };
