import { afterEach, expect, test, vi } from 'vitest';
import { StorageKey } from '#source/client/app/browser-storage';
import { openingFilesIn, openingStart } from '#source/client/page/opening-start';

const files = ['/assets/film.css', '/assets/film.js'];
const started = { count: 0 };

async function askedFiles(getItem: (key: string) => string | null): Promise<ReadonlyArray<Link>> {
  const links: Link[] = [];
  vi.stubGlobal('localStorage', { getItem });
  vi.stubGlobal('document', {
    createElement: (): Link => ({}),
    head: { append: (link: Link) => links.push(link) },
  });
  started.count += 1;
  const script = encodeURIComponent(`${openingStart(files)}export const run = ${started.count};`);
  await import(`data:text/javascript,${script}`);
  return links;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test('asks for the film together with the page on a first visit', async () => {
  await expect(askedFiles(() => null)).resolves.toStrictEqual([
    { as: 'style', crossOrigin: '', href: '/assets/film.css', rel: 'preload' },
    { crossOrigin: '', href: '/assets/film.js', rel: 'modulepreload' },
  ]);
});

test('asks for nothing when the person already saw the film', async () => {
  const getItem = vi.fn<(key: string) => string>(() => 'seen');
  await expect(askedFiles(getItem)).resolves.toStrictEqual([]);
  expect(getItem).toHaveBeenCalledExactlyOnceWith(StorageKey.OPENING);
});

test('asks for the film when the browser keeps nothing', async () => {
  const links = await askedFiles(() => {
    throw new DOMException('The storage is closed', 'SecurityError');
  });
  expect(links).toHaveLength(files.length);
});

test('finds in the page the files that it asks for', () => {
  expect(openingFilesIn(`<script>${openingStart(files)}</script>`)).toStrictEqual(files);
  expect(openingFilesIn('<main></main>')).toStrictEqual([]);
});

type Link = { as?: string; crossOrigin?: string; href?: string; rel?: string };
