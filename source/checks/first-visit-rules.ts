import { gzipSync } from 'node:zlib';
import type { SiteFile } from '#source/checks/site-files';
import { openingFilesIn } from '#source/client/page/opening-start';

const BYTES_PER_KILOBYTE = 1024;
const FAMILY_DATA_PATTERN =
  /(?<=<script data-element="family-data" type="application\/json">)[^]*?(?=<\/script>)/u;
const PAGE_FILE = 'index.html';

export function firstVisitProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  const contents = new Map(files.map(({ content, path }) => [path, content]));
  const html = String(contents.get(PAGE_FILE) ?? '');
  const addresses = openingFilesIn(html);
  if (addresses.length === 0) {
    return ['The page does not ask for the files of the opening film on a first visit'];
  }
  let openingBytes = 0;
  for (const address of addresses) {
    openingBytes += zippedSize(contents.get(address.slice(1)) ?? '');
  }
  return [
    sizeProblems({ bytes: openingBytes, most: 156, name: 'The files of the opening film' }),
    sizeProblems({
      bytes: zippedSize(html.replace(FAMILY_DATA_PATTERN, '')),
      most: 54,
      name: 'The page without the family data',
    }),
  ].flat();
}

function sizeProblems({ bytes, most, name }: MeasuredSize): ReadonlyArray<string> {
  const size = bytes / BYTES_PER_KILOBYTE;
  return size > most
    ? [`${name}: ${size.toFixed(1)} KB with gzip, limit ${String(most)} KB. It got heavier`]
    : [];
}

function zippedSize(content: Buffer | string): number {
  return gzipSync(content).length;
}

type MeasuredSize = { bytes: number; most: number; name: string };
