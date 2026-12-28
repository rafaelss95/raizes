import { expect, test } from 'vitest';
import type { SiteRequest } from '#source/checks/published-site';
import { publishedSiteProblems } from '#source/checks/published-site';
import { HttpStatus } from '#source/infrastructure/http-status';

const ADDRESS = 'https://site.test';
const files = [
  { content: Buffer.from('headers'), path: '_headers' },
  { content: Buffer.from('icon'), path: 'icons/icon.png' },
  { content: Buffer.from('page'), path: 'index.html' },
];

function siteRequest(answers: Readonly<Record<string, Response>>): SiteRequest {
  return async (address, options) => {
    await Promise.resolve();
    const { pathname } = new URL(address);
    const answer = answers[`${options?.method ?? 'GET'} ${pathname}`];
    return answer?.clone() ?? new Response('missing', { status: HttpStatus.NOT_FOUND });
  };
}

test('accepts a site that serves the build and keeps the suggestions closed', async () => {
  const request = siteRequest({
    'GET /': new Response('page', { headers: { 'x-robots-tag': 'noindex, nofollow' } }),
    'GET /api/sugestoes': new Response('{}', { status: HttpStatus.UNAUTHORIZED }),
    'GET /icons/icon.png': new Response('icon'),
    'POST /api/sugestoes': new Response('{}', { status: HttpStatus.BAD_REQUEST }),
  });
  await expect(publishedSiteProblems(ADDRESS, files, request)).resolves.toStrictEqual([]);
});

test('reports every difference between the site and the build', async () => {
  const request = siteRequest({
    'GET /': new Response('another page'),
    'GET /api/sugestoes': new Response('{}'),
    'GET /icons/icon.png': new Response('another icon'),
    'POST /api/sugestoes': new Response('{}'),
  });
  await expect(publishedSiteProblems(ADDRESS, files, request)).resolves.toStrictEqual([
    'the page is not the page of this build',
    'the page does not ask search engines to stay away',
    'icons/icon.png is not the file of this build',
    'the list of suggestions is open',
    'an empty suggestion is not refused',
  ]);
});

test('reports a build without a page', async () => {
  const problems = await publishedSiteProblems(ADDRESS, [], siteRequest({}));
  expect(problems).toContain('the page is not the page of this build');
});
