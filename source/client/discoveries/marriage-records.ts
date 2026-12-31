import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { Person } from '#source/client/family/family-types';
import type { FactDate } from '#source/client/scenes/timeline/timeline-facts';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { birthOf, deceasedPeople } from '#source/client/discoveries/life-records';
import { withRemark } from '#source/client/discoveries/record-remarks';
import { family, personOf } from '#source/client/family/family-store';
import { RecordName } from '#source/client/family/family-types';
import { marriagesOf } from '#source/client/family/marriages';
import { partnerIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { ageBetween, readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { listedText } from '#source/client/texts/stories-texts';

const LEAST_COUNT = 2;
const { records } = discoveriesTexts;

export function mostMarriagesCards(): ReadonlyArray<DiscoveryCard> {
  const counted = deceasedPeople().map((person) => ({
    marriages: marriagesOf(person).filter(({ isUnion }) => !isUnion),
    person,
  }));
  const most = Math.max(...counted.map(({ marriages }) => marriages.length));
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

function ageAt(person: Person, date: FactDate): string | null {
  const birth = birthOf(person);
  if (birth == null) {
    return null;
  }
  const exactAge = birth.isApproximate || birth.isFromBaptism ? null : ageBetween(birth, date);
  return discoveriesTexts.ageText(exactAge ?? date.year - birth.year, exactAge == null);
}

function exactDate(text: string | undefined): FactDate | null {
  const date = readFactDate(text);
  return date == null || date.day === 0 ? null : date;
}

function weddingDocumentIds({ date, partner, person }: Wedding): ReadonlyArray<string> {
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

type Wedding = {
  age: number;
  date: FactDate;
  isFromBaptism: boolean;
  partner: Person;
  person: Person;
};
