import type { ScriptFile } from '#source/checks/syntax-tree';
import type { Family } from '#source/client/family/family-types';

const SPECIAL_PATTERN = /[$()*+.?[\\\]^{|}]/gu;

export function privateNameProblems(
  files: ReadonlyArray<ScriptFile>,
  { people }: Pick<Family, 'people'>,
): ReadonlyArray<string> {
  const names = people.flatMap(({ name }) =>
    name.includes(' ') ? [name.replaceAll(SPECIAL_PATTERN, String.raw`\$&`)] : [],
  );
  if (names.length === 0) {
    return [];
  }
  const pattern = new RegExp(String.raw`(?<!\p{L})(?:${names.join('|')})(?!\p{L})`, 'u');
  return files.flatMap(({ path, text }) =>
    pattern.test(text)
      ? [`${path} has the name of someone in the family; the repository is public`]
      : [],
  );
}
