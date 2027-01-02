import type { ScriptFile } from '#source/checks/syntax-tree';

const CLASS_PATTERN = /\.(?<name>[a-z][\w-]*)/gu;
const FUNCTION_PATTERN = /:(?:has|is|not|where)\(/gu;
const GROUP_PATTERN = /,(?![^(]*\))/u;
const PART_PATTERN = /[\s+>~]+/u;
const SELECTOR_PATTERN = /(?<selectors>[^{};@]+)\{/gu;
const WHOLE_CLASS_PATTERN = /^\.(?<name>[a-z][\w-]*)(?:::?[a-z-]+|\[[^\]]*\])*$/u;

export function classNameProblems(
  files: ReadonlyArray<ScriptFile>,
  known: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const shared = sharedClasses(files);
  const knownNames = new Set(known);
  const added = [...shared].flatMap(([name, paths]) =>
    knownNames.has(name)
      ? []
      : [`.${name} has styles in ${[...paths].join(' and ')}; give each screen its own class`],
  );
  const finished = known.flatMap((name) =>
    shared.has(name) ? [] : [`.${name} lives in one file now; take it out of shared-classes.json`],
  );
  return [added, finished].flat();
}

function addPath(places: Map<string, Set<string>>, name: string, path: string): void {
  const paths = places.get(name) ?? new Set();
  places.set(name, paths.add(path));
}

function addedClasses(selector: string): ReadonlyArray<string> {
  return selector
    .replaceAll(FUNCTION_PATTERN, '(')
    .split(PART_PATTERN)
    .flatMap((part) => classesIn(part).slice(1));
}

function classesIn(part: string): ReadonlyArray<string> {
  return [...part.matchAll(CLASS_PATTERN)].map(({ groups }) => groups?.name ?? '');
}

function selectorsIn(text: string): ReadonlyArray<string> {
  return [...text.matchAll(SELECTOR_PATTERN)].flatMap(({ groups }) =>
    (groups?.selectors ?? '').split(GROUP_PATTERN).map((selector) => selector.trim()),
  );
}

function sharedClasses(files: ReadonlyArray<ScriptFile>): ReadonlyMap<string, ReadonlySet<string>> {
  const defined = new Set<string>();
  const places = new Map<string, Set<string>>();
  for (const { path, text } of files) {
    for (const selector of selectorsIn(text)) {
      const whole = WHOLE_CLASS_PATTERN.exec(selector)?.groups?.name;
      if (whole != null) {
        defined.add(whole);
        addPath(places, whole, path);
      }
      for (const name of addedClasses(selector)) {
        addPath(places, name, path);
      }
    }
  }
  return new Map([...places].filter(([name, paths]) => defined.has(name) && paths.size > 1));
}
