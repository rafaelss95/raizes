import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export function siteFiles(folder: string): ReadonlyArray<SiteFile> {
  const files: SiteFile[] = [];
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) {
      continue;
    }
    const fullPath = join(entry.parentPath, entry.name);
    files.push({
      content: readFileSync(fullPath),
      path: relative(folder, fullPath).split(sep).join('/'),
    });
  }
  return files.toSorted((one, other) => one.path.localeCompare(other.path));
}

export type SiteFile = { content: Buffer; path: string };
