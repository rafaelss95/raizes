import type { Gap } from '#source/client/questions/gaps';
import type { Period } from '#source/client/questions/period';
import { placeIn } from '#source/client/family/fact-dates';
import { rememberedByFamily, rememberedByPerson } from '#source/client/family/family-memory';
import { family, personOf } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { childIds, partnerIds } from '#source/client/family/relatives';
import { GapKind } from '#source/client/questions/gap-kind';
import { deceasedIds } from '#source/client/questions/gaps';
import { isExact } from '#source/client/questions/period';
import { birthPeriod, deathPeriod, marriagePeriod } from '#source/client/questions/periods';
import { RecordKind, RecordOffice } from '#source/client/questions/record-kinds';
import { shortPlaceText } from '#source/client/texts/place-texts';
import { questionsTexts } from '#source/client/texts/questions-texts';

const BRAZILIAN_CIVIL_YEAR = 1889;
const CIVIL_ONLY_YEAR = 1940;
const LONGEST_PERIOD = 85;
const MAXIMUM_ROUTE_COUNT = 4;
const PORTUGUESE_CIVIL_YEAR = 1911;
const documentKinds = {
  [RecordOffice.BOTH]: [questionsTexts.baptism, questionsTexts.birth],
  [RecordOffice.CHURCH]: [questionsTexts.baptism],
  [RecordOffice.CIVIL]: [questionsTexts.birth],
} satisfies Record<RecordOffice, ReadonlyArray<string>>;
const parentRecords = [RecordKind.BIRTH, RecordKind.MARRIAGE, RecordKind.DEATH];
const recordsOfGap = {
  [GapKind.BIRTH]: [RecordKind.BIRTH, RecordKind.MARRIAGE],
  [GapKind.DEATH]: [RecordKind.DEATH],
  [GapKind.FATHER]: parentRecords,
  [GapKind.MARRIAGE]: [RecordKind.MARRIAGE],
  [GapKind.MOTHER]: parentRecords,
  [GapKind.PARENTAGE]: parentRecords,
  [GapKind.PARENTS]: parentRecords,
} satisfies Record<GapKind, ReadonlyArray<RecordKind>>;
const seenProofs: ReadonlySet<Proof | undefined> = new Set([Proof.CERTIFICATE, Proof.ORIGINAL]);
const birthPlace = rememberedByPerson(readBirthPlace);
const ownedKinds = rememberedByFamily((): ReadonlyMap<string, ReadonlySet<string>> => {
  const papers = family().documents.flatMap(({ kind, ownerIds }) =>
    ownerIds.map((ownerId) => ({ kind, ownerId })),
  );
  const owned = groupedBy(papers, ({ ownerId }) => ownerId);
  return new Map(
    [...owned].map(([ownerId, own]) => [ownerId, new Set(own.map(({ kind }) => kind))]),
  );
});

export function collectionsAt(place: string): string {
  return (
    Object.values(family().places).find(
      ({ name, state }) => place === (state == null ? name : `${name}/${state}`),
    )?.records ?? ''
  );
}

export function searchRoutes(id: string, gaps: ReadonlyArray<Gap>): ReadonlyArray<SearchRoute> {
  const kinds = new Set(gaps.flatMap(({ kind }) => recordsOfGap[kind]));
  const own = [...kinds].flatMap((kind) => (isSeen(id, kind) ? [] : [routeOf(id, kind)]));
  const [main] = gaps;
  const isAboutParents = main != null && recordsOfGap[main.kind] === parentRecords;
  const ofChildren = isAboutParents ? childRoutes(id) : [];
  const routes = [ofChildren, own].flat();
  return routes
    .filter(({ period, place }) => period != null || place.length > 0)
    .toSorted((one, other) => Number(hasExactPeriod(other)) - Number(hasExactPeriod(one)))
    .slice(0, MAXIMUM_ROUTE_COUNT);
}

function childPlace(id: string): string {
  const children = childIds(id);
  const grandchildren = children.flatMap((child) => childIds(child));
  return firstPlace([children, grandchildren].flat().map((each) => birthPlace(each)));
}

function childRoutes(id: string): ReadonlyArray<SearchRoute> {
  return deceasedIds(childIds(id)).flatMap((child) => {
    const route = routeOf(child, RecordKind.CHILD_BIRTH);
    const kinds = ownedKinds().get(child);
    const isRead = documentKinds[route.office].some((kind) => kinds?.has(kind) === true);
    const isUseful = !isRead && hasExactPeriod(route) && route.place.length > 0;
    return isUseful ? [route] : [];
  });
}

function hasExactPeriod({ period }: SearchRoute): boolean {
  return period != null && isExact(period);
}

function isSeen(id: string, kind: RecordKind): boolean {
  const { birthProof, deathProof, marriageProof } = personOf(id);
  switch (kind) {
    case RecordKind.BIRTH:
    case RecordKind.CHILD_BIRTH: {
      const period = birthPeriod(id);
      return seenProofs.has(birthProof) && period != null && isExact(period);
    }
    case RecordKind.DEATH:
      return seenProofs.has(deathProof);
    case RecordKind.MARRIAGE:
      return seenProofs.has(marriageProof) || [childIds(id), partnerIds(id)].flat().length === 0;
  }
}

function officeOf(place: string, period: Period | null): RecordOffice {
  const isPortuguese = place.endsWith(questionsTexts.portugal);
  const civilYear = isPortuguese ? PORTUGUESE_CIVIL_YEAR : BRAZILIAN_CIVIL_YEAR;
  if (period != null && period.to < civilYear) {
    return RecordOffice.CHURCH;
  }
  return period != null && period.from >= CIVIL_ONLY_YEAR ? RecordOffice.CIVIL : RecordOffice.BOTH;
}

function firstPlace(places: ReadonlyArray<string>): string {
  return places.find((place) => place.length > 0) ?? '';
}

function plainPlace(text: string): string {
  return placeIn(text).replace(questionsTexts.placeStartPattern, '');
}

function readBirthPlace(id: string): string {
  const { baptism = '', birth = '', place = '', places = [] } = personOf(id);
  const known = places.find(({ fact }) => fact === LifeFact.BIRTH)?.place ?? '';
  return firstPlace([plainPlace(birth), shortPlaceText(known), plainPlace(baptism), place]);
}

function recordOf(id: string, kind: RecordKind): RecordTrace {
  const { death = '', marriage = '' } = personOf(id);
  switch (kind) {
    case RecordKind.BIRTH:
    case RecordKind.CHILD_BIRTH:
      return { own: birthPlace(id), period: usefulPeriod(birthPeriod(id)) };
    case RecordKind.DEATH:
      return { own: plainPlace(death), period: usefulPeriod(deathPeriod(id)) };
    case RecordKind.MARRIAGE:
      return { own: plainPlace(marriage), period: usefulPeriod(marriagePeriod(id)) };
  }
}

function routeOf(id: string, kind: RecordKind): SearchRoute {
  const { own, period } = recordOf(id, kind);
  const place = firstPlace([own, childPlace(id), birthPlace(id)]);
  const isGuessed = own.length === 0 && place.length > 0;
  return { isGuessed, kind, office: officeOf(place, period), period, personId: id, place };
}

function usefulPeriod(period: Period | null): Period | null {
  return period != null && period.to - period.from <= LONGEST_PERIOD ? period : null;
}

type RecordTrace = { own: string; period: Period | null };

export type SearchRoute = {
  isGuessed: boolean;
  kind: RecordKind;
  office: RecordOffice;
  period: Period | null;
  personId: string;
  place: string;
};
