import type { SiteFile } from '#source/checks/site-files';
import { HEADERS_PATH } from '#source/checks/site-rules';
import { ACCESS_EMAILS_PATH } from '#source/infrastructure/access-routes';
import { SUGGESTIONS_PATH } from '#source/infrastructure/wire-format';

const FIRST_CLOSED_STATUS = 300;
const FIRST_FAILURE_STATUS = 500;

export async function publishedSiteProblems(
  address: string,
  files: ReadonlyArray<SiteFile>,
  request: SiteRequest,
): Promise<ReadonlyArray<string>> {
  const filePaths = files.flatMap(({ path }) => (path === HEADERS_PATH ? [] : [`/${path}`]));
  const paths = ['/', ACCESS_EMAILS_PATH, SUGGESTIONS_PATH, ...filePaths];
  const results = await Promise.all(paths.map((path) => pathProblems(address, path, request)));
  return results.flat();
}

async function pathProblems(
  address: string,
  path: string,
  request: SiteRequest,
): Promise<ReadonlyArray<string>> {
  const { status } = await request(`${address}${path}`, { redirect: 'manual' });
  if (status >= FIRST_FAILURE_STATUS) {
    return [`${path} answers ${String(status)}`];
  }
  return status < FIRST_CLOSED_STATUS ? [`${path} opens without a sign-in`] : [];
}

export type SiteRequest = (address: string, options?: RequestInit) => Promise<Response>;
