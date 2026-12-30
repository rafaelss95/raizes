import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Family, FamilyDocument, Person } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { momentOf } from '#source/client/family/life-events';

const YEAR_PATTERN = /\d{4}/u;
const citationsByFamily = new WeakMap<Family, ReadonlyMap<string, Citation>>();

function firstCitation(personId: string): Citation | null {
  const loaded = family();
  const known = citationsByFamily.get(loaded) ?? citationsOf(loaded);
  citationsByFamily.set(loaded, known);
  return known.get(personId) ?? null;
}

export function knownYear(person: Person): string | null {
  if (person.isDeceased !== true) {
    return null;
  }
  const years = [ownYears(person), firstCitation(person.id)?.year ?? []].flat();
  return years.toSorted((one, other) => numberFrom(one) - numberFrom(other)).at(0) ?? null;
}

export function oldestMention(person: Person): Citation | null {
  const citation = firstCitation(person.id);
  const isOldest = citation != null && citation.year === knownYear(person);
  return isOldest && !ownYears(person).includes(citation.year) ? citation : null;
}

function citationsOf({ documents }: Family): ReadonlyMap<string, Citation> {
  const citations = new Map<string, Citation>();
  for (const document of documents) {
    const [year] = YEAR_PATTERN.exec(document.year) ?? [];
    if (document.isClue === true || year == null) {
      continue;
    }
    for (const id of [document.people, document.ownerIds].flat()) {
      const known = citations.get(id);
      if (known == null || numberFrom(year) < numberFrom(known.year)) {
        citations.set(id, { document, year });
      }
    }
  }
  return citations;
}

function ownYears(person: Person): ReadonlyArray<string> {
  return [LifeFact.BAPTISM, LifeFact.MARRIAGE].flatMap((fact) => momentOf(person, fact).year ?? []);
}

type Citation = { document: FamilyDocument; year: string };
