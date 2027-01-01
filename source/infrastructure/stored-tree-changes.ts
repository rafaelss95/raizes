import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { ActiveEntry } from '#source/client/tree-changes/changed-family';
import type { Environment } from '#source/infrastructure/cloudflare';
import { activeEntries, inOrder } from '#source/client/tree-changes/changed-family';
import { treeEntryOrNull } from '#source/client/tree-changes/read-change';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const ALL_CHANGES_KEY = 'tree-changes';
const SAME_KEY_WAIT_IN_MILLISECONDS = 1100;

export async function activeTreeChanges(
  environment: Environment,
): Promise<ReadonlyArray<ActiveEntry>> {
  const known = await knownTreeEntries(environment);
  try {
    return activeEntries(await withStoredEntries(environment, known));
  } catch {
    return activeEntries(known);
  }
}

export async function allTreeEntries(environment: Environment): Promise<ReadonlyArray<TreeEntry>> {
  const known = await knownTreeEntries(environment);
  const entries = await withStoredEntries(environment, known);
  if (entries.length > known.length) {
    await keepAll(environment, entries);
  }
  return entries;
}

export async function keptTreeChanges(
  environment: Environment,
): Promise<ReadonlyArray<ActiveEntry>> {
  return activeEntries(await knownTreeEntries(environment));
}

export async function storeTreeEntry(
  environment: Environment,
  entry: TreeEntry,
): Promise<ReadonlyArray<TreeEntry>> {
  await environment.SUGESTOES.put(`${KeyPrefix.TREE_CHANGE}${entry.id}`, JSON.stringify(entry));
  const known = await knownTreeEntries(environment);
  const others = known.filter(({ id }) => id !== entry.id);
  const entries = await withStoredEntries(environment, [...others, entry]);
  await keepAll(environment, entries);
  return entries;
}

async function keepAll(environment: Environment, entries: ReadonlyArray<TreeEntry>): Promise<void> {
  const text = JSON.stringify({ entries });
  try {
    await environment.SUGESTOES.put(ALL_CHANGES_KEY, text);
  } catch {
    await new Promise((resolve) => {
      setTimeout(resolve, SAME_KEY_WAIT_IN_MILLISECONDS);
    });
    await environment.SUGESTOES.put(ALL_CHANGES_KEY, text);
  }
}

async function knownTreeEntries(environment: Environment): Promise<ReadonlyArray<TreeEntry>> {
  const stored = parsedJson(await environment.SUGESTOES.get(ALL_CHANGES_KEY));
  const listed = valueAt(stored, 'entries');
  return (Array.isArray(listed) ? (listed as ReadonlyArray<unknown>) : []).flatMap(
    (entry) => treeEntryOrNull(entry) ?? [],
  );
}

async function withStoredEntries(
  environment: Environment,
  known: ReadonlyArray<TreeEntry>,
): Promise<ReadonlyArray<TreeEntry>> {
  const knownKeys = new Set(known.map(({ id }) => `${KeyPrefix.TREE_CHANGE}${id}`));
  const keys = await storedKeys(environment, KeyPrefix.TREE_CHANGE);
  const missing = await Promise.all(
    keys.flatMap(({ name }) => (knownKeys.has(name) ? [] : [environment.SUGESTOES.get(name)])),
  );
  const read = missing.flatMap((text) => treeEntryOrNull(parsedJson(text)) ?? []);
  return inOrder([known, read].flat());
}
