import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { FactSources, PersonDetail } from '#source/client/family/family-types';
import type { Citation } from '#source/family-file/citations';
import type { StoredPerson, StoredPlace } from '#source/family-file/stored-family';
import { DocumentFactKind } from '#source/client/family/document-record';
import { LifeFact, Proof, Sex } from '#source/client/family/family-types';
import { normalizedText } from '#source/client/family/names';
import { fromText } from '#source/client/texts/family-file-texts';
import { occupationNames, recordedFactsTexts } from '#source/client/texts/recorded-facts-texts';
import { isAccepted, isCertain, tellsFact } from '#source/family-file/citations';
import { recordedFiliations } from '#source/family-file/recorded-filiations';
import { recordedRelatives } from '#source/family-file/recorded-people';
import { yearsOfAge } from '#source/family-file/written-age';

const FULL_DATE_PATTERN = /^\d{2}\/\d{2}\/\d{4}$/u;
const YEAR_PATTERN = /\d{4}/u;
const documentKinds = {
  [LifeFact.BAPTISM]: DocumentFactKind.BAPTISM,
  [LifeFact.BIRTH]: DocumentFactKind.BIRTH,
  [LifeFact.DEATH]: DocumentFactKind.DEATH,
  [LifeFact.MARRIAGE]: DocumentFactKind.MARRIAGE,
} as const satisfies Partial<Record<LifeFact, DocumentFactKind>>;

export function withRecordedFacts(person: StoredPerson, sources: RecordedSources): StoredPerson {
  const citations = sources.citations.filter((citation) => isAccepted(citation, person));
  const told = [
    person.birth == null ? recordedBirth(citations, sources.places) : null,
    person.death == null ? recordedDeath(person, citations) : null,
  ].flatMap((fact) => fact ?? []);
  const workDetails = recordedWork(person, citations);
  return {
    ...person,
    ...told.at(0)?.fact,
    ...told.at(1)?.fact,
    ...(workDetails.length > 0 && { details: [person.details ?? [], workDetails].flat() }),
    ...recordedFiliations(person, citations),
    ...recordedRelatives(person, citations),
    ...sourcesOf(
      person,
      [recordedSources(citations), told.map(({ sources: ofFact }) => ofFact)].flat(),
    ),
  };
}

function documentText({ document }: Citation): string {
  return recordedFactsTexts.fromDocument(document.kind, document.year);
}

export function paperDate({ document, record }: Citation): string {
  const dates = record.facts.flatMap(({ date = '' }) =>
    FULL_DATE_PATTERN.test(date) && date.endsWith(document.year) ? [date] : [],
  );
  const [latest = document.year] = dates.toSorted((one, other) =>
    dayKey(other).localeCompare(dayKey(one)),
  );
  return latest;
}

function birthText(age: RecordedAge | null, origin: RecordedOrigin | null): string | null {
  if (age != null) {
    const { citation, year, years } = age;
    return recordedFactsTexts.bornAround({
      age: years,
      birthYear: numberFrom(year) - years,
      document: documentText(citation),
      place: origin?.place ?? null,
    });
  }
  return origin == null
    ? null
    : recordedFactsTexts.native(origin.place, documentText(origin.citation));
}

function dayKey(date: string): string {
  return date.split('/').toReversed().join('');
}

function recordedAge(citations: ReadonlyArray<Citation>): RecordedAge | null {
  const [closest = null] = citations
    .flatMap((citation) => {
      const years = yearsOfAge(citation.cited.age ?? '');
      const [year] = YEAR_PATTERN.exec(citation.document.year) ?? [];
      return years == null || year == null ? [] : [{ citation, year, years }];
    })
    .toSorted((one, other) => one.years - other.years);
  return closest;
}

function recordedBirth(
  citations: ReadonlyArray<Citation>,
  places: Readonly<Record<string, StoredPlace>>,
): RecordedFact | null {
  const age = recordedAge(citations);
  const origin = recordedOrigin(citations, places);
  const known = [age?.citation, origin?.citation].flatMap((citation) => citation ?? []);
  const birth = birthText(age, origin);
  return birth == null
    ? null
    : {
        fact: { birth, birthProof: proofOf(known) },
        sources: { [LifeFact.BIRTH]: documentIds(known) },
      };
}

function recordedOrigin(
  citations: ReadonlyArray<Citation>,
  places: Readonly<Record<string, StoredPlace>>,
): RecordedOrigin | null {
  const origins = citations.flatMap((citation) => {
    const place = places[citation.cited.birthplace?.placeId ?? ''];
    return place == null ? [] : [{ citation, place: placeText(place) }];
  });
  const [first = null] = origins;
  return origins.every(({ place }) => place === first?.place) ? first : null;
}

function documentIds(citations: ReadonlyArray<Citation>): ReadonlyArray<string> {
  return [...new Set(citations.map(({ document }) => document.id))];
}

function placeText({ fromText: written, name, state }: StoredPlace): string {
  const place = written ?? fromText(name);
  return state == null ? place : `${place}/${state}`;
}

function proofOf(citations: ReadonlyArray<Citation>): Proof {
  return citations.every((citation) => isCertain(citation)) ? Proof.DOCUMENT : Proof.PROBABLE;
}

function recordedDeath(
  { sex }: StoredPerson,
  citations: ReadonlyArray<Citation>,
): RecordedFact | null {
  const [first] = citations
    .filter(({ cited }) => cited.isDeceased === true)
    .toSorted((one, other) => dayKey(paperDate(one)).localeCompare(dayKey(paperDate(other))));
  return first == null
    ? null
    : {
        fact: {
          death: recordedFactsTexts.wasDead(
            paperDate(first),
            documentText(first),
            sex === Sex.FEMALE,
          ),
          deathProof: proofOf([first]),
        },
        sources: { [LifeFact.DEATH]: [first.document.id] },
      };
}

function recordedSources(citations: ReadonlyArray<Citation>): FactSources {
  return Object.fromEntries(
    Object.entries(documentKinds).flatMap(([fact, kind]) => {
      const ids = documentIds(citations.filter((citation) => tellsFact(citation, kind)));
      return ids.length === 0 ? [] : [[fact, ids]];
    }),
  );
}

function recordedWork(
  { details = [] }: StoredPerson,
  citations: ReadonlyArray<Citation>,
): ReadonlyArray<PersonDetail> {
  if (details.some(({ label }) => recordedFactsTexts.isWork(label))) {
    return [];
  }
  const works = new Map<string, PersonDetail>();
  for (const citation of citations) {
    const work = occupationNames[normalizedText(citation.cited.occupation ?? '')];
    if (work != null && !works.has(work)) {
      works.set(work, {
        label: recordedFactsTexts.workIn(citation.document.year),
        text: recordedFactsTexts.workText(work, documentText(citation)),
      });
    }
  }
  return [...works.values()];
}

function sourcesOf(
  person: StoredPerson,
  recorded: ReadonlyArray<FactSources>,
): Pick<StoredPerson, 'factSources'> {
  const factSources = Object.fromEntries(
    [recorded, person.factSources ?? {}].flat().flatMap((sources) => Object.entries(sources)),
  );
  return Object.keys(factSources).length === 0 ? {} : { factSources };
}

type RecordedAge = { citation: Citation; year: string; years: number };

type RecordedFact = { fact: Partial<StoredPerson>; sources: FactSources };

type RecordedOrigin = { citation: Citation; place: string };

export type RecordedSources = {
  citations: ReadonlyArray<Citation>;
  places: Readonly<Record<string, StoredPlace>>;
};
