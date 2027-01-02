import type {
  Environment,
  KeyPage,
  KeyValueStore,
  ListOptions,
} from '#source/infrastructure/cloudflare';

const lastingStores = new WeakMap<KeyValueStore, KeyValueStore>();

export function lastingStore(store: KeyValueStore): KeyValueStore {
  return lastingStores.get(store) ?? store;
}

export function withRequestMemory(environment: Environment): Environment {
  const { SUGESTOES: store } = environment;
  const remembering = rememberingStore(store);
  lastingStores.set(remembering, store);
  return { ...environment, SUGESTOES: remembering };
}

function rememberingStore(store: KeyValueStore): KeyValueStore {
  const lists = new Map<string, Promise<KeyPage>>();
  const texts = new Map<string, Promise<string | null>>();
  function get(key: string): Promise<string | null>;
  function get(keys: ReadonlyArray<string>): Promise<ReadonlyMap<string, string | null>>;
  function get(
    key: ReadonlyArray<string> | string,
  ): Promise<ReadonlyMap<string, string | null> | string | null> {
    return typeof key === 'string' ? remembered(texts, key, () => store.get(key)) : store.get(key);
  }
  const forgettingAround = async (key: string, write: () => Promise<void>): Promise<void> => {
    forget(lists, texts, key);
    try {
      await write();
    } finally {
      forget(lists, texts, key);
    }
  };
  return {
    delete: (key) => forgettingAround(key, () => store.delete(key)),
    get,
    getWithMetadata: (key, type) => store.getWithMetadata(key, type),
    list: (options: ListOptions) =>
      options.cursor == null
        ? remembered(lists, options.prefix, () => store.list(options))
        : store.list(options),
    put: (key, value, options) => forgettingAround(key, () => store.put(key, value, options)),
  };
}

function forget(lists: Map<string, unknown>, texts: Map<string, unknown>, key: string): void {
  texts.delete(key);
  for (const prefix of lists.keys()) {
    if (!key.startsWith(prefix)) {
      continue;
    }
    lists.delete(prefix);
  }
}

async function remembered<T>(
  values: Map<string, Promise<T>>,
  key: string,
  read: () => Promise<T>,
): Promise<T> {
  const value = values.get(key) ?? read();
  values.set(key, value);
  try {
    return await value;
  } catch (error) {
    if (values.get(key) === value) {
      values.delete(key);
    }
    throw error;
  }
}
