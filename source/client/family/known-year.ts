import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Mention } from '#source/client/family/document-record';
import type { Family, Person } from '#source/client/family/family-types';
import { family, personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { momentOf } from '#source/client/family/life-events';
import { childIds } from '#source/client/family/relatives';

const YEAR_PATTERN = /\d{4}/u;
const citationsByFamily = new WeakMap<Family, ReadonlyMap<string, Mention>>();

export function firstCitation(personId: string): Mention | null {
  const loaded = family();
  const known = citationsByFamily.get(loaded) ?? citationsOf(loaded);
  citationsByFamily.set(loaded, known);
  return known.get(personId) ?? null;
}

export function knownYear(person: Person): string | null {
  if (person.isDeceased !== true) {
    return null;
  }
  const years = [ownYears(person), tellingCitation(person.id)?.year ?? []].flat();
  return years.toSorted((one, other) => numberFrom(one) - numberFrom(other)).at(0) ?? null;
}

export function oldestMention(person: Person): Mention | null {
  const citation = firstCitation(person.id);
  const isOldest = citation != null && citation.year === knownYear(person);
  return isOldest && !ownYears(person).includes(citation.year) ? citation : null;
}

function citationsOf({ documents, people }: Family): ReadonlyMap<string, Mention> {
  const citations = new Map<string, Mention>();
  const add = (id: string, mention: Mention): void => {
    const [year] = YEAR_PATTERN.exec(mention.year) ?? [];
    const known = citations.get(id);
    if (year != null && (known == null || numberFrom(year) < numberFrom(known.year))) {
      citations.set(id, { ...mention, year });
    }
  };
  for (const document of documents) {
    if (document.isClue === true) {
      continue;
    }
    for (const id of [document.people, document.ownerIds].flat()) {
      add(id, { title: document.title, year: document.year });
    }
  }
  for (const { id, mentions = [] } of people) {
    for (const mention of mentions) {
      add(id, mention);
    }
  }
  return citations;
}

function hasOlderChild(id: string, year: string): boolean {
  return childIds(id).some((childId) => {
    const child = personOf(childId);
    return [YEAR_PATTERN.exec(child.shortBirth)?.at(0) ?? [], ownYears(child)]
      .flat()
      .some((known) => numberFrom(known) < numberFrom(year));
  });
}

function ownYears(person: Person): ReadonlyArray<string> {
  return [LifeFact.BAPTISM, LifeFact.MARRIAGE].flatMap((fact) => momentOf(person, fact).year ?? []);
}

function tellingCitation(id: string): Mention | null {
  const citation = firstCitation(id);
  return citation == null || hasOlderChild(id, citation.year) ? null : citation;
}
