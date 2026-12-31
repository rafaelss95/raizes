import type { Family, Person } from '#source/client/family/family-types';
import { documentLabel } from '#source/client/family/document-label';

export function sourceProblems(family: Family): ReadonlyArray<string> {
  const { documents, people } = family;
  const documentIds = new Set(documents.map(({ id }) => id));
  const labels = new Set(documents.map((document) => documentLabel(document)));
  const personIds = new Set(people.map(({ id }) => id));
  const titles = new Set(documents.flatMap(({ title }) => (labels.has(title) ? [] : [title])));
  const repeated =
    labels.size < documents.length ? ['Two documents have the same title and year'] : [];
  return [
    repeated,
    people.flatMap((person, index) => {
      const place = `Person ${String(index + 1)} of the family data`;
      return [
        hasStrangeGodparent(person, personIds) ? `${place} has an unknown godparent` : [],
        hasStrangeSource(person, documentIds) ? `${place} has a fact with an unknown source` : [],
        (person.sources ?? []).some((source) => titles.has(source))
          ? `${place} has a source that repeats a document title without a link`
          : [],
      ].flat();
    }),
  ].flat();
}

function hasStrangeGodparent(
  { godchildren = [], godparents = [] }: Person,
  personIds: ReadonlySet<string>,
): boolean {
  return [godchildren, godparents]
    .flat()
    .some(({ personId }) => personId != null && !personIds.has(personId));
}

function hasStrangeSource({ factSources = {} }: Person, documentIds: ReadonlySet<string>): boolean {
  return Object.values(factSources)
    .flat()
    .some((source) => !documentIds.has(source) && !URL.canParse(source));
}
