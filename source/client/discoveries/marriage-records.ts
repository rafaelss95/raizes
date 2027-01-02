import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { FactDate } from '#source/client/family/fact-dates';
import type { Person } from '#source/client/family/family-types';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { deceasedPeople, nearestBirthOf } from '#source/client/discoveries/life-records';
import { withRemark } from '#source/client/discoveries/record-remarks';
import { ageBetween } from '#source/client/family/ages';
import { readFactDate } from '#source/client/family/fact-dates';
import { family, personOf } from '#source/client/family/family-store';
import { RecordName } from '#source/client/family/family-types';
import { marriagesOf } from '#source/client/family/marriages';
import { areFormerSpouses, partnerIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { listedText } from '#source/client/texts/joined-text';
import { panelCopy } from '#source/client/texts/panel-texts';
import { greatest } from '#source/domain/extremes';

const LEAST_COUNT = 2;
const { records } = discoveriesTexts;

export function ageAt(person: Person, date: FactDate): string | null {
  const birth = nearestBirthOf(person);
  if (birth == null) {
    return null;
  }
  const { isApproximate, isFromBaptism } = birth;
  const exactAge = isApproximate ? null : ageBetween(birth, date);
  const isKnown = exactAge != null && !isFromBaptism;
  return discoveriesTexts.ageText(exactAge ?? date.year - birth.year, !isKnown);
}

export function deceasedCouples(): ReadonlyArray<Couple> {
  const seen = new Set<string>();
  return deceasedPeople().flatMap((person) => {
    seen.add(person.id);
    return partnerIds(person.id).flatMap((partnerId) => {
      const partner = personOf(partnerId);
      return partner.isDeceased === true && !seen.has(partnerId)
        ? [[person, partner] as const]
        : [];
    });
  });
}

export function longestMarriageCards(): ReadonlyArray<DiscoveryCard> {
  const unions = deceasedCouples().flatMap((couple) => unionOf(couple) ?? []);
  const [longest] = unions.toSorted((one, other) => other.years - one.years);
  if (longest == null) {
    return [];
  }
  const { couple, end, isApproximate, start, years } = longest;
  const [partner, person] = couple;
  const { ageText, approximateMarriage, marriageSpan, titled } = discoveriesTexts;
  const card = {
    documentIds: weddingDocumentIds({ date: start, partner, person }),
    label: records.longestMarriage,
    personIds: couple.map(({ id }) => id),
    text: marriageSpan(start.year, end.person.name, end.date.year),
    title: titled(listedText(couple.map(({ name }) => name)), ageText(years, isApproximate)),
    warnings: isApproximate ? [approximateMarriage] : [],
  };
  return [cardOf(card)];
}

export function mostMarriagesCards(): ReadonlyArray<DiscoveryCard> {
  const counted = deceasedPeople().map((person) => ({
    marriages: marriagesOf(person).filter(({ isUnion }) => !isUnion),
    person,
  }));
  const most = greatest(counted.map(({ marriages }) => marriages.length));
  if (most < LEAST_COUNT) {
    return [];
  }
  const holders = counted.filter(({ marriages }) => marriages.length === most);
  const [only] = holders.length === 1 ? holders : [];
  const years = (only?.marriages ?? []).flatMap(({ year }) => (year == null ? [] : [String(year)]));
  const card = {
    label: records.mostMarriages,
    personIds: holders.map(({ person }) => person.id),
    text: years.length === most ? discoveriesTexts.marriageYears(years) : '',
    title: discoveriesTexts.marriageCount(
      listedText(holders.map(({ person }) => person.name)),
      most,
    ),
  };
  return [cardOf(withRemark(card, RecordName.MOST_MARRIAGES, only?.person.id ?? null))];
}

export function youngestMarriageCards(): ReadonlyArray<DiscoveryCard> {
  const weddings = deceasedPeople().flatMap((person) =>
    partnerIds(person.id).flatMap((partnerId) => weddingOf(person, partnerId) ?? []),
  );
  const [youngest] = weddings.toSorted((one, other) => one.age - other.age);
  if (youngest == null) {
    return [];
  }
  const { age, date, isFromBaptism, partner, person } = youngest;
  const { ageText, baptismAges, marriedWith, monthOf, titled } = discoveriesTexts;
  const card = {
    documentIds: weddingDocumentIds(youngest),
    label: records.youngestMarriage,
    personIds: [person.id],
    text: marriedWith(monthOf(date.month, date.year), partner.name, ageAt(partner, date)),
    title: titled(person.name, isFromBaptism ? baptismAges(age) : ageText(age, false)),
    warnings: isFromBaptism ? [discoveriesTexts.baptismAgeWarning] : [],
  };
  return [cardOf(withRemark(card, RecordName.YOUNGEST_MARRIAGE, person.id))];
}

function exactDate(text: string | undefined): FactDate | null {
  const date = readFactDate(text);
  return date == null || date.day === 0 ? null : date;
}

function unionOf(couple: Couple): Union | null {
  const [partner, person] = couple;
  const start = readFactDate(toldMarriageOf(partner.id, person.id)?.text);
  const deaths = couple.flatMap((spouse) => {
    const date = readFactDate(spouse.death, spouse.shortDeath);
    return date == null ? [] : [{ date, person: spouse }];
  });
  const [end] = deaths.toSorted((one, other) => one.date.year - other.date.year);
  if (
    start == null ||
    end == null ||
    deaths.length === 1 ||
    areFormerSpouses(partner.id, person.id)
  ) {
    return null;
  }
  const isUncertain = start.isApproximate || end.date.isApproximate;
  const exactYears = isUncertain ? null : ageBetween(start, end.date);
  const years = exactYears ?? end.date.year - start.year;
  return { couple, end, isApproximate: exactYears == null, start, years };
}

function weddingDocumentIds({ date, partner, person }: WeddingCouple): ReadonlyArray<string> {
  return family().documents.flatMap(({ id, kind, ownerIds, year }) =>
    kind === panelCopy.marriage &&
    year === String(date.year) &&
    [partner.id, person.id].every((ownerId) => ownerIds.includes(ownerId))
      ? [id]
      : [],
  );
}

function weddingOf(person: Person, partnerId: string): Wedding | null {
  const partner = personOf(partnerId);
  const date = exactDate(toldMarriageOf(person.id, partnerId)?.text);
  const birth = exactDate(person.birth);
  const known = birth ?? exactDate(person.baptism);
  if (partner.isDeceased !== true || date == null || known == null) {
    return null;
  }
  const age = ageBetween(known, date);
  return age == null || age < 0
    ? null
    : { age, date, isFromBaptism: birth == null, partner, person };
}

export type Couple = readonly [Person, Person];

type Death = { date: FactDate; person: Person };

type Union = { couple: Couple; end: Death; isApproximate: boolean; start: FactDate; years: number };

type Wedding = WeddingAge & WeddingCouple;

type WeddingAge = { age: number; isFromBaptism: boolean };

type WeddingCouple = { date: FactDate; partner: Person; person: Person };
