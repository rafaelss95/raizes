import type { ActiveEntry } from '#source/client/tree-changes/changed-family';
import type { Environment } from '#source/infrastructure/cloudflare';
import { familyOrNull } from '#source/client/family/family-file';
import { familyWithoutTexts, guestTextsFile } from '#source/client/family/reading-texts';
import { guestFamily } from '#source/client/guest/guest-family';
import { pageJson } from '#source/client/page/page-json';
import { changedFamily } from '#source/client/tree-changes/changed-family';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { digestOf } from '#source/infrastructure/access';
import { GUEST_TEXTS_FILE } from '#source/infrastructure/access-rules';
import { chosenReservedIds } from '#source/infrastructure/documents';
import { HttpStatus } from '#source/infrastructure/http-status';
import { wholeDocuments } from '#source/infrastructure/reading-texts';
import { activeTreeChanges } from '#source/infrastructure/stored-tree-changes';
import { KeyPrefix } from '#source/infrastructure/wire-format';

enum GuestPart {
  FAMILY = 'family',
  TEXTS = 'texts',
}

const FAMILY_PATTERN =
  /(?<start><script[^>]*data-element="family-data"[^>]*>)(?<text>.*?)(?<end><\/script>)/su;
const GUEST_PAGE_PATH = '/guest/';
const HOME_PATH = '/';
const SAME_STATUS: number = HttpStatus.SAME_AS_BEFORE;
const textHeaders = {
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
};

export async function guestPage(environment: Environment, request: Request): Promise<Response> {
  const page = new URL(GUEST_PAGE_PATH, request.url);
  const state = await treeState(environment);
  if (!isChanged(state)) {
    return environment.ASSETS.fetch(new Request(page, request));
  }
  const built = await environment.ASSETS.fetch(new Request(page));
  const html = await built.text();
  const text = await openText(environment, request, GuestPart.FAMILY, {
    ...state,
    guestVersion: versionOf(built),
  });
  const headers = new Headers(built.headers);
  headers.delete('content-length');
  headers.delete('etag');
  headers.set('cache-control', 'private, no-store');
  return new Response(
    html.replace(FAMILY_PATTERN, (match, start: string, old: string, end: string) =>
      [start, text, end].join(''),
    ),
    { headers, status: built.status },
  );
}

export async function guestTexts(environment: Environment, request: Request): Promise<Response> {
  const state = await treeState(environment);
  if (isChanged(state)) {
    const page = await environment.ASSETS.fetch(new Request(new URL(GUEST_PAGE_PATH, request.url)));
    await page.body?.cancel();
    const text = await openText(environment, request, GuestPart.TEXTS, {
      ...state,
      guestVersion: versionOf(page),
    });
    return new Response(text, {
      headers: { ...textHeaders, 'cache-control': 'private, no-store' },
    });
  }
  const file = new URL(GUEST_TEXTS_FILE, new URL(HOME_PATH, request.url));
  const built = await environment.ASSETS.fetch(new Request(file, request));
  if (!built.ok && built.status !== SAME_STATUS) {
    throw new UnreadableFamilyError();
  }
  return new Response(built.body, {
    headers: { ...textHeaders, 'cache-control': 'private, no-cache', etag: versionOf(built) },
    status: built.status,
  });
}

function isChanged({ changes, closedIds }: TreeState): boolean {
  return changes.length > 0 || closedIds.size > 0;
}

async function openText(
  environment: Environment,
  request: Request,
  part: GuestPart,
  { changes, closedIds, guestVersion }: ChangedPage,
): Promise<string> {
  const whole = await environment.ASSETS.fetch(new Request(new URL(HOME_PATH, request.url)));
  const version = whole.headers.get('etag');
  const ids = changes.map(({ id }) => id).join(' ');
  const digest = await digestOf([guestVersion, version, ids, ...closedIds].join(' '));
  const keyOf = (each: GuestPart): string => `${KeyPrefix.GUEST_FAMILY}${each}:${digest}`;
  const kept = version == null ? null : await environment.SUGESTOES.get(keyOf(part));
  if (kept != null) {
    return kept;
  }
  const family = familyOrNull(pageFamilyText(await whole.text()));
  if (family == null) {
    throw new UnreadableFamilyError();
  }
  const documents = await wholeDocuments(
    environment,
    family.documents.filter(({ id }) => !closedIds.has(id)),
  );
  const open = guestFamily(changedFamily({ ...family, documents }, changes));
  const texts = {
    [GuestPart.FAMILY]: pageJson(familyWithoutTexts(open)),
    [GuestPart.TEXTS]: guestTextsFile(open),
  } satisfies Record<GuestPart, string>;
  if (version != null) {
    await Promise.all(
      Object.values(GuestPart).map((each) =>
        environment.SUGESTOES.put(keyOf(each), texts[each], { expirationTtl: 2_592_000 }),
      ),
    );
  }
  return texts[part];
}

function pageFamilyText(html: string): string {
  return FAMILY_PATTERN.exec(html)?.groups?.text ?? '';
}

async function treeState(environment: Environment): Promise<TreeState> {
  const [changes, closedIds] = await Promise.all([
    activeTreeChanges(environment),
    chosenReservedIds(environment),
  ]);
  return { changes, closedIds };
}

function versionOf({ headers }: Response): string {
  return headers.get('etag') ?? '';
}

type ChangedPage = PageVersion & TreeState;

type PageVersion = { guestVersion: string };

type TreeState = { changes: ReadonlyArray<ActiveEntry>; closedIds: ReadonlySet<string> };
