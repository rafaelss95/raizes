import type { ScriptFile } from '#source/checks/syntax-tree';

const digitRules = [
  { advice: 'counts digits by repeating their sign, use a count', pattern: /\\{1,2}d\\{1,2}d/u },
  { advice: 'writes the digits as a range, use their sign', pattern: /\[[^\]\s'"]*0-9/u },
];

export function digitPatternProblems(files: ReadonlyArray<ScriptFile>): ReadonlyArray<string> {
  return files.flatMap(({ path, text }) =>
    digitRules.flatMap(({ advice, pattern }) => (pattern.test(text) ? [`${path} ${advice}`] : [])),
  );
}
