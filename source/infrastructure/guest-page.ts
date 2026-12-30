import type { ActiveEntry } from '#source/client/tree-changes/changed-family';
import type { Environment } from '#source/infrastructure/cloudflare';
import { familyOrNull } from '#source/client/family/family-file';
import { guestFamily } from '#source/client/guest/guest-family';
import { changedFamily } from '#source/client/tree-changes/changed-family';
import { UnreadableFamilyError } from '#source/errors/unreadable-family-error';
import { digestOf } from '#source/infrastructure/access';
import { activeTreeChanges } from '#source/infrastructure/stored-tree-changes';
import { KeyPrefix } from '#source/infrastructure/wire-format';

const FAMILY_PATTERN =
  /(?<start><script[^>]*data-element="family-data"[^>]*>)(?<text>.*?)(?<end><\/script>)/su;
const GUEST_PAGE_PATH = '/guest/';
const HOME_PATH = '/';

export async function guestPage(environment: Environment, request: Request): Promise<Response> {
  const page = new URL(GUEST_PAGE_PATH, request.url);
  const changes = await activeTreeChanges(environment);
  if (changes.length === 0) {
    return environment.ASSETS.fetch(new Request(page, request));
  }
  const built = await environment.ASSETS.fetch(new Request(page));
  const html = await built.text();
  const text = await openFamilyText(environment, request, {
    changes,
    guestVersion: built.headers.get('etag') ?? '',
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

async function openFamilyText(
  environment: Environment,
  request: Request,
  { changes, guestVersion }: ChangedPage,
): Promise<string> {
  const whole = await environment.ASSETS.fetch(new Request(new URL(HOME_PATH, request.url)));
  const version = whole.headers.get('etag');
  const ids = changes.map(({ id }) => id).join(' ');
  const key = `${KeyPrefix.GUEST_FAMILY}${await digestOf([guestVersion, version, ids].join(' '))}`;
  const kept = version == null ? null : await environment.SUGESTOES.get(key);
  if (kept != null) {
    return kept;
  }
  const family = familyOrNull(pageFamilyText(await whole.text()));
  if (family == null) {
    throw new UnreadableFamilyError();
  }
  const open = guestFamily(changedFamily(family, changes));
  const text = JSON.stringify(open).replaceAll('<', String.raw`\u003c`);
  if (version != null) {
    await environment.SUGESTOES.put(key, text, { expirationTtl: 2_592_000 });
  }
  return text;
}

function pageFamilyText(html: string): string {
  return FAMILY_PATTERN.exec(html)?.groups?.text ?? '';
}

type ChangedPage = { changes: ReadonlyArray<ActiveEntry>; guestVersion: string };
