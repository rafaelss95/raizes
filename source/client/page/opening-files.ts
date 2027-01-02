const OPENING_MODULE = '/scenes/opening/opening-film.ts';

export function openingFiles(chunks: ReadonlyArray<BuiltChunk>): ReadonlyArray<string> {
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const pages = chunks.filter(({ isEntry }) => isEntry);
  const films = chunks.filter(
    ({ facadeModuleId }) => facadeModuleId?.endsWith(OPENING_MODULE) === true,
  );
  const ownFiles = neededFiles(pages, byName);
  return [...neededFiles(films, byName)].filter((file) => !ownFiles.has(file)).toSorted();
}

function neededFiles(
  starts: ReadonlyArray<BuiltChunk>,
  byName: ReadonlyMap<string, BuiltChunk>,
): ReadonlySet<string> {
  const files = new Set<string>();
  const waiting = [...starts];
  for (let chunk = waiting.pop(); chunk != null; chunk = waiting.pop()) {
    if (files.has(chunk.fileName)) {
      continue;
    }
    files.add(chunk.fileName);
    for (const style of chunk.styles) {
      files.add(style);
    }
    for (const name of chunk.imports) {
      const next = byName.get(name);
      if (next != null) {
        waiting.push(next);
      }
    }
  }
  return files;
}

export type BuiltChunk = {
  facadeModuleId: string | null;
  fileName: string;
  imports: ReadonlyArray<string>;
  isEntry: boolean;
  styles: ReadonlyArray<string>;
};
