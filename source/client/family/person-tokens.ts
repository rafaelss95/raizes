import type { Family } from '#source/client/family/family-types';
import { documentLabel } from '#source/client/family/document-label';

const TOKEN_PATTERN = /\{(?:document|person):[^{}]*\}/gu;

export function textWithNames(text: string, { documents, people }: NamedFamily): string {
  const words = new Map<string, string>(
    [
      people.map(({ id, name }) => [`{person:${id}}`, name] as const),
      documents.map((document) => [`{document:${document.id}}`, documentLabel(document)] as const),
    ].flat(),
  );
  return text.replaceAll(TOKEN_PATTERN, (token) => {
    const word = words.get(token);
    return word == null ? token : JSON.stringify(word).slice(1, -1);
  });
}

export function unknownTokens(family: Family): ReadonlyArray<string> {
  return textWithNames(JSON.stringify(family), family).match(TOKEN_PATTERN) ?? [];
}

type NamedFamily = { documents: Family['documents']; people: Family['people'] };
