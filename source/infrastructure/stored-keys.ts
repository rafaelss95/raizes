import type { Environment, StoredKey } from '#source/infrastructure/cloudflare';

export async function storedKeys(
  environment: Environment,
  prefix: string,
): Promise<ReadonlyArray<StoredKey>> {
  const keys: StoredKey[] = [];
  let cursor: string | null = null;
  do {
    const page = await environment.SUGESTOES.list({ prefix, ...(cursor != null && { cursor }) });
    keys.push(...page.keys);
    cursor = page.list_complete ? null : (page.cursor ?? null);
  } while (cursor != null);
  return keys;
}
