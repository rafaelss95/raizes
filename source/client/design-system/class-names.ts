export function classNames(...names: ReadonlyArray<string | false>): string {
  return names.filter((name) => name !== false).join(' ');
}
