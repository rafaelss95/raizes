import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { Proof } from '#source/client/family/family-types';
import { Relation } from '#source/client/tree-changes/change-types';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { ACCESS_EMAILS_PATH } from '#source/infrastructure/access-routes';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import {
  BACKUPS_PATH,
  PERSON_PHOTOS_PATH,
  RESEARCH_PATH,
  SITE_FAILURES_PATH,
  SuggestionKind,
  SuggestionStatus,
  SUGGESTIONS_PATH,
  TREE_CHANGES_PATH,
  wireFields,
} from '#source/infrastructure/wire-format';
import worker from '#source/infrastructure/worker';
import { moveClock, SCREEN_MOMENT } from '#tests/screens/frozen-clock';
import { personPhoto } from '#tests/screens/screen-pictures';
import { VisitorRole } from '#tests/screens/visitor-role';
import { memoryBucket } from '#tests/support/memory-bucket';
import { memoryStore } from '#tests/support/memory-store';
import { addition, editOf } from '#tests/support/tree-entries';

const { ADMINISTRATOR: administrator, FAMILY: family, OWNER: owner } = VisitorRole;
const SITE = 'http://localhost';
const emails = {
  [VisitorRole.ADMINISTRATOR]: 'davi@example.test',
  [VisitorRole.FAMILY]: 'dora@example.test',
  [VisitorRole.GUEST]: 'visita@example.test',
  [VisitorRole.NEWCOMER]: 'alma@example.test',
  [VisitorRole.OWNER]: 'alma@example.test',
} satisfies Record<VisitorRole, string>;
const photos = [
  ['line1', '#8fb8a8'],
  ['line4', '#c7a27c'],
  ['sister', '#a9b7d9'],
] as const;

export async function usedVisit(assets: Environment['ASSETS']): Promise<Visit> {
  const visit = emptyVisit();
  const ask = asker(assets, visit);
  await grantAccess(ask);
  await changeTree(ask);
  await suggest(ask);
  await tellNews(ask);
  moveClock(SCREEN_MOMENT);
  await ask(administrator, '/api/access');
  return visit;
}

export function emptyVisit(): Visit {
  const store = memoryStore();
  store.entries.clear();
  return { bucket: memoryBucket(), store };
}

export function copiedVisit({ bucket, store }: Visit): Visit {
  const copy = emptyVisit();
  for (const [key, entry] of store.entries) {
    copy.store.entries.set(key, entry);
  }
  for (const [key, file] of bucket.files) {
    copy.bucket.files.set(key, file);
  }
  return copy;
}

export function visitEnvironment(
  assets: Environment['ASSETS'],
  { bucket, store }: Visit,
  role: VisitorRole,
): Environment {
  return {
    ACCESS_ADMINISTRATORS: emails.owner,
    ASSETS: assets,
    AUTHENTICATION_MODE: 'development',
    BACKUPS: bucket,
    DEVELOPMENT_EMAIL: emails[role],
    SITE_ADDRESS: SITE,
    SUGESTOES: store,
  };
}

function asker(assets: Environment['ASSETS'], visit: Visit): Ask {
  return async (role, path, body, method = body == null ? 'GET' : 'POST') => {
    const isPhoto = body instanceof Uint8Array;
    const response = await worker.fetch(
      new Request(`${SITE}${path}`, {
        headers: { 'content-type': isPhoto ? 'image/jpeg' : 'application/json' },
        method,
        ...(body != null && { body: isPhoto ? new Uint8Array(body) : JSON.stringify(body) }),
      }),
      visitEnvironment(assets, visit, role),
    );
    const text = await response.text();
    if (!response.ok) {
      throw new TypeError(
        `The server answered ${String(response.status)} to ${method} ${path}: ${text}.`,
      );
    }
    return parsedJson(text);
  };
}

async function changeTree(ask: Ask): Promise<void> {
  moveClock('2026-05-14T12:00:00.000Z');
  await ask(owner, BACKUPS_PATH, {});
  await ask(owner, TREE_CHANGES_PATH, {
    change: addition(Relation.CHILD, {
      person: {
        facts: {},
        id: 'added-00000001',
        isDeceased: false,
        name: 'Tito Pinhal',
        notes: [],
        parentageProof: Proof.FAMILY,
        sex: null,
      },
      relativeId: 'cousin',
    }),
    id: '00000001',
  });
  await ask(owner, TREE_CHANGES_PATH, {
    change: editOf(
      'oldcousin',
      { facts: {}, name: 'Selma Lago' },
      { facts: {}, name: 'Selma Lago Pinhal' },
    ),
    id: '00000002',
  });
}

async function grantAccess(ask: Ask): Promise<void> {
  moveClock('2026-04-01T12:00:00.000Z');
  for (const access of [
    { email: emails.administrator, personId: 'line2', profile: AccessProfile.ADMINISTRATOR },
    { email: emails.family, personId: 'sister', profile: AccessProfile.FAMILY },
    { email: 'levi@example.test', personId: 'motherbrother', profile: AccessProfile.FAMILY },
  ]) {
    await ask(owner, ACCESS_EMAILS_PATH, access);
  }
  await ask(owner, `${ACCESS_EMAILS_PATH}/${emails.owner}`, { personId: 'line1' }, 'PATCH');
  moveClock('2026-05-19T12:00:00.000Z');
  await ask(owner, ACCESS_EMAILS_PATH, {
    dayCount: 7,
    email: emails.guest,
    profile: AccessProfile.GUEST,
  });
  for (const [personId, color] of photos) {
    await ask(owner, `${PERSON_PHOTOS_PATH}/${personId}`, await personPhoto(color), 'PUT');
  }
}

async function suggest(ask: Ask): Promise<void> {
  moveClock('2026-05-16T12:00:00.000Z');
  const clock = await sentId(
    ask(family, SUGGESTIONS_PATH, {
      [wireFields.author]: 'Dora',
      [wireFields.kind]: SuggestionKind.PERSON,
      [wireFields.message]: 'O clarinete ficou com o tio Clóvis.\nEle ainda toca nas festas.',
      [wireFields.personId]: 'line4',
      [wireFields.personName]: 'Fausto Lago',
    }),
  );
  const date = await sentId(
    ask(family, SUGGESTIONS_PATH, {
      [wireFields.author]: 'Dora',
      [wireFields.kind]: SuggestionKind.PERSON,
      [wireFields.message]: 'A data do casamento está trocada.',
      [wireFields.personId]: 'line9',
      [wireFields.personName]: 'Iracema Pomar',
    }),
  );
  moveClock('2026-05-17T12:00:00.000Z');
  await ask(
    owner,
    `${SUGGESTIONS_PATH}/${clock}`,
    {
      [wireFields.message]: 'Você tem uma foto dele?',
      [wireFields.status]: SuggestionStatus.WAITING,
    },
    'PATCH',
  );
  await ask(
    owner,
    `${SUGGESTIONS_PATH}/${date}`,
    { [wireFields.status]: SuggestionStatus.APPROVED },
    'PATCH',
  );
}

async function tellNews(ask: Ask): Promise<void> {
  moveClock('2026-05-18T12:00:00.000Z');
  await ask(family, SUGGESTIONS_PATH, {
    [wireFields.author]: 'Dora',
    [wireFields.kind]: SuggestionKind.GENERAL,
    [wireFields.message]: 'Achei um álbum antigo na casa da tia.',
  });
  await ask(owner, `${RESEARCH_PATH}/lostbaptism`, {
    [wireFields.message]: 'Vi no livro de 1901.',
  });
  await ask(family, SITE_FAILURES_PATH, {
    message: 'The map is not ready',
    name: 'TypeError',
    places: 'main.js:1:10',
    screen: 'map',
    version: 'abcdef1',
  });
}

async function sentId(answer: Promise<unknown>): Promise<string> {
  return String(valueAt(await answer, wireFields.id));
}

type Ask = (
  role: VisitorRole,
  path: string,
  body?: JsonRecord | Uint8Array,
  method?: string,
) => Promise<unknown>;

export type Visit = {
  bucket: ReturnType<typeof memoryBucket>;
  store: ReturnType<typeof memoryStore>;
};
