import type { IncomingMessage, ServerResponse } from 'node:http';
import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { build } from 'vite';
import { PUBLIC_FOLDER } from '#scripts/site-folders';
import { freezeClock } from '#tests/screens/frozen-clock';
import { screenFamily } from '#tests/screens/screen-family';
import { sheetPicture } from '#tests/screens/screen-pictures';
import { VisitorRole } from '#tests/screens/visitor-role';
import { readWorkerModules } from '#tests/screens/worker-modules';

const DEFAULT_PORT = 4620;
const FAILURE_STATUS = 500;
const FOLDER = 'node_modules/.cache/screens';
const BUILT_FOLDER = join(FOLDER, 'site');
const SCREEN_FAMILY_FILE = join(FOLDER, 'family.json');
const SCREEN_VERSION = 'abcdef1234567890abcdef1234567890abcdef12';
const methodsWithoutBody = new Set(['GET', 'HEAD']);
const PORT = numberOrNull(process.argv.at(-1) ?? '') ?? DEFAULT_PORT;
const SITE_ADDRESS = `http://localhost:${String(PORT)}`;
const types = new Map([
  ['.css', 'text/css'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript'],
  ['.json', 'application/json'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webmanifest', 'application/manifest+json'],
  ['.webp', 'image/webp'],
]);

mkdirSync(FOLDER, { recursive: true });
writeFileSync(SCREEN_FAMILY_FILE, JSON.stringify(screenFamily));
process.env.FAMILY_FILE = SCREEN_FAMILY_FILE;
process.env.WORKERS_CI_COMMIT_SHA = SCREEN_VERSION;
await build({
  build: { copyPublicDir: false, outDir: join(process.cwd(), BUILT_FOLDER) },
  configFile: 'vite.config.ts',
});
freezeClock();
readWorkerModules();
const { default: worker } = await import('#source/infrastructure/worker');
const { copiedVisit, emptyVisit, usedVisit, visitEnvironment } =
  await import('#tests/screens/screen-visits');
const assets = { fetch: sentFile };
const used = await usedVisit(assets);
const visits = new Map<string, ReturnType<typeof emptyVisit>>();
const roles = new Map<string, VisitorRole>(Object.values(VisitorRole).map((role) => [role, role]));
createServer(respond).listen(PORT);

async function answer(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const [roleName = '', visitName = ''] = String(request.headers['x-screen-visit'] ?? '').split(
    ':',
  );
  const role = roles.get(roleName) ?? VisitorRole.OWNER;
  const key = `${role}:${visitName}`;
  const visit = visits.get(key) ?? newVisit(role);
  visits.set(key, visit);
  const method = request.method ?? 'GET';
  const names = Object.entries(request.headers);
  const headers = Object.fromEntries(names.map(([name, value]) => [name, String(value)]));
  const answered = await worker.fetch(
    new Request(new URL(request.url ?? '/', SITE_ADDRESS), {
      headers,
      method,
      ...(!methodsWithoutBody.has(method) && { body: await sentBytes(request) }),
    }),
    visitEnvironment(assets, visit, role),
  );
  response.writeHead(answered.status, Object.fromEntries(answered.headers));
  response.end(Buffer.from(await answered.arrayBuffer()));
}

function newVisit(role: VisitorRole): ReturnType<typeof emptyVisit> {
  const isNewcomer = role === VisitorRole.NEWCOMER;
  return isNewcomer ? emptyVisit() : copiedVisit(used);
}

function fail(response: ServerResponse, errors: ReadonlyArray<unknown>): void {
  process.stderr.write(`${errors.join(' ')}\n`);
  response.writeHead(FAILURE_STATUS).end();
}

function respond(request: IncomingMessage, response: ServerResponse): void {
  answer(request, response).catch((...errors: ReadonlyArray<unknown>) => fail(response, errors));
}

async function sentBytes(request: IncomingMessage): Promise<Uint8Array<ArrayBuffer>> {
  const parts: Uint8Array[] = [];
  for await (const part of request as AsyncIterable<Uint8Array>) {
    parts.push(part);
  }
  return new Uint8Array(Buffer.concat(parts));
}

async function sentFile({ url }: Request): Promise<Response> {
  const pathname = decodeURIComponent(new URL(url).pathname);
  const picture = await sheetPicture(pathname);
  if (picture != null) {
    return new Response(new Uint8Array(picture), { headers: { 'content-type': 'image/webp' } });
  }
  const name = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  const path = [BUILT_FOLDER, PUBLIC_FOLDER]
    .map((folder) => join(folder, name))
    .find((file) => existsSync(file) && statSync(file).isFile());
  return path == null || pathname.startsWith('/documents/')
    ? new Response(null, { status: 404 })
    : new Response(new Uint8Array(readFileSync(path)), {
        headers: {
          'content-type': types.get(extname(path)) ?? 'application/octet-stream',
          etag: `"${String(statSync(path).size)}"`,
        },
      });
}
