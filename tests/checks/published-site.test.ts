import { expect, test } from 'vitest';
import { publishedSiteProblems } from '#source/checks/published-site';
import { HttpStatus } from '#source/infrastructure/http-status';

const ADDRESS = 'https://site.test';
const files = [
  { content: Buffer.from('headers'), path: '_headers' },
  { content: Buffer.from('page'), path: 'index.html' },
  { content: Buffer.from('icon'), path: 'icons/icon.png' },
];

test('accepts a site that sends every visitor to the sign-in', async () => {
  const asked: string[] = [];
  const problems = await publishedSiteProblems(ADDRESS, files, (address) => {
    asked.push(address);
    return Promise.resolve(Response.redirect('https://team.test/login'));
  });
  expect(problems).toStrictEqual([]);
  expect(asked).toStrictEqual([
    `${ADDRESS}/`,
    `${ADDRESS}/api/access-emails`,
    `${ADDRESS}/api/sugestoes`,
    `${ADDRESS}/index.html`,
    `${ADDRESS}/icons/icon.png`,
  ]);
});

test('reports what opens without a sign-in and what fails', async () => {
  const opened = await publishedSiteProblems(ADDRESS, [], () =>
    Promise.resolve(new Response('page')),
  );
  const failed = await publishedSiteProblems(ADDRESS, [], () =>
    Promise.resolve(new Response('', { status: HttpStatus.OUT_OF_SERVICE })),
  );
  expect(opened).toStrictEqual([
    '/ opens without a sign-in',
    '/api/access-emails opens without a sign-in',
    '/api/sugestoes opens without a sign-in',
  ]);
  expect(failed.at(0)).toBe(`/ answers ${String(HttpStatus.OUT_OF_SERVICE)}`);
});
