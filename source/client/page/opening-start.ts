import { StorageKey } from '#source/client/app/browser-storage';

const FILES_PATTERN = /const openingFiles = (?<files>\[[^\]]*\]);/u;

export function openingFilesIn(html: string): ReadonlyArray<string> {
  const { files = '[]' } = FILES_PATTERN.exec(html)?.groups ?? {};
  const parsed: unknown = JSON.parse(files);
  return Array.isArray(parsed) ? parsed.filter((file) => typeof file === 'string') : [];
}

export function openingStart(files: ReadonlyArray<string>): string {
  return `(() => { let isFirstVisit = true; try { isFirstVisit = localStorage.getItem('${StorageKey.OPENING}') == null; } catch {} if (!isFirstVisit) { return; } const openingFiles = ${JSON.stringify(files)}; for (const file of openingFiles) { const link = document.createElement('link'); link.crossOrigin = ''; link.href = file; if (file.endsWith('.css')) { link.rel = 'preload'; link.as = 'style'; } else { link.rel = 'modulepreload'; } document.head.append(link); } })();`;
}
