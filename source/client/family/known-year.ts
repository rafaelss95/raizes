import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Family, FamilyDocument, Person } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { momentOf } from '#source/client/family/life-events';
import { YearKind } from '#source/client/family/year-kind';

const YEAR_PATTERN = /\d{4}/u;
const citationsByFamily = new WeakMap<Family, ReadonlyMap<string, Citation>>();

export function firstCitation(personId: string): Citation | null {
  const loaded = family();
  const known = citationsByFamily.get(loaded) ?? citationsOf(loaded);
  citationsByFamily.set(loaded, known);
  return known.get(personId) ?? null;
}

export function knownYear(person: Person): KnownYear | null {
  if (person.isDeceased !== true) {
    return null;
  }
  const baptism = momentOf(person, LifeFact.BAPTISM).year;
  const marriage = momentOf(person, LifeFact.MARRIAGE).year;
  if (baptism != null) {
    return { kind: YearKind.BAPTIZED, year: baptism };
  } else if (marriage != null) {
    return { kind: YearKind.MARRIED, year: marriage };
  }
  const citation = firstCitation(person.id);
  return citation == null ? null : { kind: YearKind.CITED, year: citation.year };
}

function citationsOf({ documents }: Family): ReadonlyMap<string, Citation> {
  const citations = new Map<string, Citation>();
  for (const document of documents) {
    const [year] = YEAR_PATTERN.exec(document.year) ?? [];
    if (document.isClue === true || year == null) {
      continue;
    }
    for (const id of [document.people, document.personId, document.partnerId ?? []].flat()) {
      const known = citations.get(id);
      if (known == null || numberFrom(year) < numberFrom(known.year)) {
        citations.set(id, { document, year });
      }
    }
  }
  return citations;
}

type Citation = { document: FamilyDocument; year: string };

type KnownYear = { kind: YearKind; year: string };
