import type { Environment } from '#source/infrastructure/cloudflare';
import { isRecord, parsedJson, textsOf, valueAt } from '#source/infrastructure/json-values';

export const ACCESS_RULES_FILE = 'access-rules.json';
export const CALENDAR_FAMILY_FILE = 'calendar-family.json';
export const INQUIRIES_FILE = 'research-inquiries.json';
export const SEARCHES_FILE = 'research-searches.json';
export const SITE_VERSION_FILE = 'site-version.txt';
export const TREE_NEWS_FILE = 'email-news.json';
export const TREE_WATCH_FILE = 'tree-watch.json';
const DOCUMENT_TEXTS_FOLDER = 'document-texts';
export const GUEST_TEXTS_FILE = `${DOCUMENT_TEXTS_FOLDER}/guests.json`;
export const READING_TEXTS_FILE = `${DOCUMENT_TEXTS_FOLDER}/all.jsonl`;
const closedRules: AccessRules = {
  branchesByPerson: new Map(),
  documents: [],
  peopleBySubject: new Map(),
  updates: [],
};
const rulesByAssets = new WeakMap<Environment['ASSETS'], AccessRules>();

export async function accessRules(environment: Environment): Promise<AccessRules> {
  const { ASSETS } = environment;
  const known = rulesByAssets.get(ASSETS);
  if (known != null) {
    return known;
  }
  const text = await builtText(environment, ACCESS_RULES_FILE);
  const written = parsedJson(text);
  if (!isRecord(written)) {
    return closedRules;
  }
  const rules = {
    branchesByPerson: textListsAt(written, 'branchesByPerson'),
    documents: listAt(written, 'documents').map((entry) => documentRule(entry)),
    peopleBySubject: textListsAt(written, 'peopleBySubject'),
    updates: listAt(written, 'updates').map((entry) => {
      const { documentId, people } = newsSubject(entry);
      return { documentId, people, update: valueAt(entry, 'update') };
    }),
  };
  rulesByAssets.set(ASSETS, rules);
  return rules;
}

export function builtFile(environment: Environment, file: string): Promise<Response> {
  const address = new URL(file, environment.SITE_ADDRESS ?? 'http://localhost');
  return environment.ASSETS.fetch(new Request(address));
}

export async function builtText(environment: Environment, file: string): Promise<string | null> {
  const response = await builtFile(environment, file);
  return response.ok ? response.text() : null;
}

export function documentTextsFile(id: string): string {
  return `${DOCUMENT_TEXTS_FOLDER}/${id}.json`;
}

export function isWorkerFile(pathname: string): boolean {
  return (
    [
      ACCESS_RULES_FILE,
      CALENDAR_FAMILY_FILE,
      INQUIRIES_FILE,
      SEARCHES_FILE,
      SITE_VERSION_FILE,
      TREE_NEWS_FILE,
      TREE_WATCH_FILE,
    ].some((file) => pathname === `/${file}`) || pathname.startsWith(`/${DOCUMENT_TEXTS_FOLDER}/`)
  );
}

export function newsSubject(entry: unknown): NewsSubject {
  const documentId = valueAt(entry, 'documentId');
  return {
    documentId: typeof documentId === 'string' ? documentId : null,
    people: textsOf(valueAt(entry, 'people')),
  };
}

function documentRule(entry: unknown): DocumentRule {
  return {
    files: textsOf(valueAt(entry, 'files')),
    id: String(valueAt(entry, 'id')),
    isOpenToGuests: valueAt(entry, 'isOpenToGuests') === true,
    isReserved: valueAt(entry, 'isReserved') !== false,
    ownerIds: textsOf(valueAt(entry, 'ownerIds')),
    people: textsOf(valueAt(entry, 'people')),
  };
}

function listAt(value: unknown, key: string): ReadonlyArray<unknown> {
  const list = valueAt(value, key);
  return Array.isArray(list) ? (list as ReadonlyArray<unknown>) : [];
}

function textListsAt(value: unknown, key: string): ReadonlyMap<string, ReadonlyArray<string>> {
  const lists = valueAt(value, key);
  return new Map(
    Object.entries(isRecord(lists) ? lists : {}).map(([id, list]) => [id, textsOf(list)]),
  );
}

export type AccessRules = {
  branchesByPerson: ReadonlyMap<string, ReadonlyArray<string>>;
  documents: ReadonlyArray<DocumentRule>;
  peopleBySubject: ReadonlyMap<string, ReadonlyArray<string>>;
  updates: ReadonlyArray<NewsSubject & UpdateText>;
};

export type DocumentRule = {
  files: ReadonlyArray<string>;
  id: string;
  isOpenToGuests: boolean;
  isReserved: boolean;
  ownerIds: ReadonlyArray<string>;
  people: ReadonlyArray<string>;
};

export type NewsSubject = { documentId: string | null; people: ReadonlyArray<string> };

type UpdateText = { update: unknown };
