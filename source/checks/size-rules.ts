import { gzipSync } from 'node:zlib';
import type { SiteFile } from '#source/checks/site-files';

const BYTES_PER_KILOBYTE = 1024;
const sizeLimits = [
  { kilobytes: 240, name: 'The script of the page', pattern: /^assets\/main-[^/]+\.js$/u },
  { kilobytes: 40, name: 'The style of the page', pattern: /^assets\/main-[^/]+\.css$/u },
  { kilobytes: 200, name: 'The script of the book', pattern: /^assets\/book-pages-[^/]+\.js$/u },
] as const;

export function sizeProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const { kilobytes, name, pattern } of sizeLimits) {
    const sent = files.filter(({ path }) => pattern.test(path));
    let size = 0;
    for (const { content } of sent) {
      size += gzipSync(content).length;
    }
    const sentKilobytes = Math.ceil(size / BYTES_PER_KILOBYTE);
    if (sent.length === 0) {
      problems.push(`${name} is not in the build, so its size has no limit`);
    } else if (sentKilobytes > kilobytes) {
      problems.push(
        `${name} has ${sentKilobytes} KB compressed, over its limit of ${kilobytes} KB`,
      );
    }
  }
  return problems;
}
