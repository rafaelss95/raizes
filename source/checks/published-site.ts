import type { SiteFile } from '#source/checks/site-files';
import { HEADERS_PATH, PAGE_PATH } from '#source/checks/site-rules';
import { SUGGESTIONS_PATH } from '#source/infrastructure/api';
import { wireFields } from '#source/infrastructure/wire-format';

const BAD_REQUEST_STATUS = 400;
const UNAUTHORIZED_STATUS = 401;

export async function publishedSiteProblems(
  address: string,
  files: ReadonlyArray<SiteFile>,
  request: SiteRequest,
): Promise<ReadonlyArray<string>> {
  const results = await Promise.all([
    pageProblems(address, files, request),
    ...files.map((file) => fileProblems(address, file, request)),
    suggestionProblems(address, request),
  ]);
  return results.flat();
}

async function fileProblems(
  address: string,
  { content, path }: SiteFile,
  request: SiteRequest,
): Promise<ReadonlyArray<string>> {
  if (path === HEADERS_PATH || path === PAGE_PATH) {
    return [];
  }
  const response = await request(`${address}/${path}`);
  const received = Buffer.from(await response.arrayBuffer());
  return response.ok && received.equals(content) ? [] : [`${path} is not the file of this build`];
}

async function pageProblems(
  address: string,
  files: ReadonlyArray<SiteFile>,
  request: SiteRequest,
): Promise<ReadonlyArray<string>> {
  const response = await request(`${address}/?check=${String(Date.now())}`);
  const received = Buffer.from(await response.arrayBuffer());
  const page = files.find(({ path }) => path === PAGE_PATH);
  const problems: string[] = [];
  if (page == null || !received.equals(page.content)) {
    problems.push('the page is not the page of this build');
  }
  if (!(response.headers.get('x-robots-tag') ?? '').includes('noindex')) {
    problems.push('the page does not ask search engines to stay away');
  }
  return problems;
}

async function suggestionProblems(
  address: string,
  request: SiteRequest,
): Promise<ReadonlyArray<string>> {
  const [list, emptySuggestion] = await Promise.all([
    request(`${address}${SUGGESTIONS_PATH}`),
    request(`${address}${SUGGESTIONS_PATH}`, {
      body: JSON.stringify({ [wireFields.author]: 'Check', [wireFields.message]: '' }),
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    }),
  ]);
  const problems: string[] = [];
  if (list.status !== UNAUTHORIZED_STATUS) {
    problems.push('the list of suggestions is open');
  }
  if (emptySuggestion.status !== BAD_REQUEST_STATUS) {
    problems.push('an empty suggestion is not refused');
  }
  return problems;
}

export type SiteRequest = (address: string, options?: RequestInit) => Promise<Response>;
