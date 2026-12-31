import type { Family } from '#source/client/family/family-types';

const TOKEN_PATTERN = /\{person:(?<id>[^{}]*)\}/gu;

export function textWithNames(text: string, { people }: Pick<Family, 'people'>): string {
  const names = new Map(people.map(({ id, name }) => [id, name]));
  return text.replaceAll(TOKEN_PATTERN, (token, id: string) => {
    const name = names.get(id);
    return name == null ? token : JSON.stringify(name).slice(1, -1);
  });
}

export function unknownTokens(family: Family): ReadonlyArray<string> {
  return textWithNames(JSON.stringify(family), family).match(TOKEN_PATTERN) ?? [];
}
