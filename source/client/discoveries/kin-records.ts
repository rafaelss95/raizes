import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { Couple } from '#source/client/discoveries/marriage-records';
import type { Person } from '#source/client/family/family-types';
import type { FactDate } from '#source/client/scenes/timeline/timeline-facts';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { deceasedPeople, nearestBirthOf } from '#source/client/discoveries/life-records';
import { ageAt, deceasedCouples } from '#source/client/discoveries/marriage-records';
import { family, personOf } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import {
  isWeakLink,
  isWeakLinkBetween,
  LinkLevel,
  levelOf,
} from '#source/client/family/link-level';
import { provenPath } from '#source/client/family/proven-path';
import { ancestorDepths, parentIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { ageBetween, readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { listedText } from '#source/client/texts/joined-text';

const DATE_PART_LENGTH = 2;
const GRANDPARENT_DEPTH = 2;
const { kin } = discoveriesTexts;

enum CoupleRelation {
  DISTANT_COUSINS = 'distant-cousins',
  FIRST_COUSINS = 'first-cousins',
  RELATIVES = 'relatives',
}

export function ageGapCards(): ReadonlyArray<DiscoveryCard> {
  const gaps = deceasedCouples().flatMap((couple) => gapOf(couple) ?? []);
  const [widest] = gaps.toSorted((one, other) => other.years - one.years);
  if (widest == null || widest.years === 0) {
    return [];
  }
  const { elder, isApproximate, isFromBaptism, isProbable, years, younger } = widest;
  const people = [elder, younger];
  const names = listedText(people.map(({ name }) => name));
  const card = {
    documentIds: sharedDocumentIds(people.map(({ id }) => id)),
    label: kin.ageGap,
    personIds: people.map(({ id }) => id),
    text: weddingAges(elder, younger) ?? '',
    title: discoveriesTexts.titled(names, discoveriesTexts.ageText(years, isApproximate)),
    warnings: [
      isProbable ? [discoveriesTexts.probableAge] : [],
      isFromBaptism ? [discoveriesTexts.baptismAgeWarning] : [],
      isApproximate && !isFromBaptism && !isProbable ? [discoveriesTexts.approximateAge] : [],
    ].flat(),
  };
  return [cardOf(card)];
}

export function cousinCards(): ReadonlyArray<DiscoveryCard> {
  return deceasedCouples().flatMap((couple) => {
    const { ancestorIds, relation } = sharedAncestry(couple);
    if (ancestorIds.length === 0) {
      return [];
    }
    const names = listedText(ancestorIds.map((id) => personOf(id).name));
    const isWeak = couple.some(({ id }) =>
      ancestorIds.some((ancestorId) => isWeakPath(id, ancestorId)),
    );
    const ids = couple.map(({ id }) => id);
    const areFirstCousins = relation === CoupleRelation.FIRST_COUSINS;
    const areRelatives = relation === CoupleRelation.RELATIVES;
    const card = {
      documentIds: sharedDocumentIds(ids),
      label: areRelatives ? kin.relatives : kin.cousins,
      personIds: ids,
      text: areFirstCousins ? kin.grandchildren(names) : kin.descendants(names),
      title: listedText(couple.map(({ name }) => name)),
      warnings: isWeak ? [kin.weakAncestry] : [],
    };
    return [cardOf(card)];
  });
}

export function sameDayCards(): ReadonlyArray<DiscoveryCard> {
  const births = deceasedPeople().flatMap((person) => {
    const date = readFactDate(person.birth);
    const parents = parentIds(person.id);
    return date == null || date.day === 0 || parents.length === 0
      ? []
      : [{ date, key: [...parents, dayText(date)].join(' '), parents, person }];
  });
  return [...groupedBy(births, ({ key }) => key).values()].flatMap((group) => {
    const [first] = group;
    if (first == null || group.length === 1) {
      return [];
    }
    const people = group.map(({ person }) => person);
    const ids = people.map(({ id }) => id);
    const parents = listedText(first.parents.map((id) => personOf(id).name));
    const card = {
      documentIds: sharedDocumentIds(ids),
      label: kin.sameDay,
      personIds: ids,
      text: kin.bornTogether(dayText(first.date), parents),
      title: listedText(people.map(({ name }) => name)),
      warnings: ids.some((id) => isWeakLink(id)) ? [kin.weakSiblings] : [],
    };
    return [cardOf(card)];
  });
}

function dayText({ day, month, year }: FactDate): string {
  const parts = [day, month].map((part) => String(part).padStart(DATE_PART_LENGTH, '0'));
  return [...parts, year].join('/');
}

function gapOf(couple: Couple): AgeGap | null {
  const births = couple.flatMap((person) => {
    const date = nearestBirthOf(person);
    return date == null ? [] : [{ date, person }];
  });
  const [first, last] = births.toSorted((one, other) => orderOf(one.date) - orderOf(other.date));
  if (first == null || last == null) {
    return null;
  }
  const exactGap = births.some(({ date }) => date.isApproximate)
    ? null
    : ageBetween(first.date, last.date);
  const isFromBaptism = births.some(({ date }) => date.isFromBaptism);
  return {
    elder: first.person,
    isApproximate: isFromBaptism || exactGap == null,
    isFromBaptism,
    isProbable: births.some(
      ({ date, person: { baptismProof, birthProof, proof } }) =>
        levelOf((date.isFromBaptism ? baptismProof : birthProof) ?? proof) === LinkLevel.PROBABLE,
    ),
    years: exactGap ?? last.date.year - first.date.year,
    younger: last.person,
  };
}

function isWeakPath(personId: string, ancestorId: string): boolean {
  const path = provenPath(personId, ancestorId) ?? [];
  return path.some(({ childId, parentId }) => isWeakLinkBetween(parentId, childId));
}

function orderOf({ day, month, year }: FactDate): number {
  return Date.UTC(year, month, day);
}

function relationAt(depths: ReadonlyArray<number>): CoupleRelation {
  if (depths.every((depth) => depth === GRANDPARENT_DEPTH)) {
    return CoupleRelation.FIRST_COUSINS;
  }
  return depths.every((depth) => depth >= GRANDPARENT_DEPTH)
    ? CoupleRelation.DISTANT_COUSINS
    : CoupleRelation.RELATIVES;
}

function sharedAncestry([one, other]: Couple): SharedAncestry {
  const ofOther = ancestorDepths(other.id);
  const shared = [...ancestorDepths(one.id)].flatMap(([id, depth]) => {
    const otherDepth = ofOther.get(id);
    return otherDepth == null ? [] : [{ depths: [depth, otherDepth], id, sum: depth + otherDepth }];
  });
  const closest = Math.min(...shared.map(({ sum }) => sum));
  const nearest = shared.filter(({ sum }) => sum === closest);
  const depths = nearest.flatMap((ancestor) => ancestor.depths);
  return { ancestorIds: nearest.map(({ id }) => id), relation: relationAt(depths) };
}

function sharedDocumentIds(personIds: ReadonlyArray<string>): ReadonlyArray<string> {
  return family().documents.flatMap(({ id, isClue = false, ownerIds }) =>
    !isClue && personIds.every((personId) => ownerIds.includes(personId)) ? [id] : [],
  );
}

function weddingAges(elder: Person, younger: Person): string | null {
  const date = readFactDate(toldMarriageOf(elder.id, younger.id)?.text);
  const ages = date == null ? [] : [elder, younger].map((person) => ageAt(person, date));
  const [elderAge = null, youngerAge = null] = ages;
  if (date == null || elderAge == null || youngerAge == null) {
    return null;
  }
  const when =
    date.month === 0 ? String(date.year) : discoveriesTexts.monthOf(date.month, date.year);
  return kin.weddingAges(when, [elder.name, elderAge], [younger.name, youngerAge]);
}

type AgeGap = {
  elder: Person;
  isApproximate: boolean;
  isFromBaptism: boolean;
  isProbable: boolean;
  years: number;
  younger: Person;
};

type SharedAncestry = { ancestorIds: ReadonlyArray<string>; relation: CoupleRelation };
