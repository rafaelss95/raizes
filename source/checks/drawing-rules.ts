import type { ScriptFile } from '#source/checks/syntax-tree';

const DRAWING_PATTERN = /(?<quote>["'])(?<path>M[\d.][^"']{10,})\k<quote>/gu;

export function drawingProblems(files: ReadonlyArray<ScriptFile>): ReadonlyArray<string> {
  const owners = new Map<string, string>();
  return files.flatMap(({ path, text }) =>
    [...drawingsIn(text)].flatMap((drawing) => {
      const owner = owners.get(drawing);
      owners.set(drawing, owner ?? path);
      return owner == null ? [] : [`${path} repeats the drawing ${drawing} of ${owner}`];
    }),
  );
}

function drawingsIn(text: string): ReadonlySet<string> {
  return new Set([...text.matchAll(DRAWING_PATTERN)].map(({ groups }) => groups?.path ?? ''));
}
