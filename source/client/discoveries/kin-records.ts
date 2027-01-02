import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { Couple } from '#source/client/discoveries/marriage-records';
import type { FactDate } from '#source/client/family/fact-dates';
import type { Person } from '#source/client/family/family-types';
import { cardOf } from '#source/client/discoveries/discovery-card';
import { deceasedPeople, nearestBirthOf } from '#source/client/discoveries/life-records';
import { ageAt, deceasedCouples } from '#source/client/discoveries/marriage-records';
import { ageBetween } from '#source/client/family/ages';
import { readFactDate } from '#source/client/family/fact-dates';
import { family, personOf } from '#source/client/family/family-store';
import { commonAncestry, isWeakAncestry } from '#source/client/family/kin-couples';
import { isWeakLevel, isWeakLink, levelOf } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';
import { toldMarriageOf } from '#source/client/family/told-marriages';
import { twinIds, twinsWord } from '#source/client/family/twins';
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
    const ids = couple.map(({ id }) => id);
    const [one, other] = couple;
    const ancestry = commonAncestry(one.id, other.id);
    if (ancestry == null) {
      return [];
    }
    const { ancestorIds, firstDepth, secondDepth } = ancestry;
    const names = listedText(ancestorIds.map((id) => personOf(id).name));
    const relation = relationAt([firstDepth, secondDepth]);
    const areFirstCousins = relation === CoupleRelation.FIRST_COUSINS;
    const areRelatives = relation === CoupleRelation.RELATIVES;
    const card = {
      documentIds: sharedDocumentIds(ids),
      label: areRelatives ? kin.relatives : kin.cousins,
      personIds: ids,
      text: areFirstCousins ? kin.grandchildren(names) : kin.descendants(names),
      title: listedText(couple.map(({ name }) => name)),
      warnings: isWeakAncestry(ids, ancestry) ? [kin.weakAncestry] : [],
    };
    return [cardOf(card)];
  });
}

export function twinCards(): ReadonlyArray<DiscoveryCard> {
  const deceased = deceasedPeople().map(({ id }) => id);
  const told = new Set<string>();
  return deceased.flatMap((id) => {
    const ids = [id, ...twinIds(id).filter((twin) => deceased.includes(twin))];
    const date = readFactDate(personOf(id).birth);
    if (told.has(id) || date == null || ids.length === 1) {
      return [];
    }
    for (const twin of ids) {
      told.add(twin);
    }
    const parents = listedText(parentIds(id).map((parentId) => personOf(parentId).name));
    const card = {
      documentIds: sharedDocumentIds(ids),
      label: kin.twins,
      personIds: ids,
      text: kin.bornTogether(dayText(date), parents, twinsWord(ids)),
      title: listedText(ids.map((twin) => personOf(twin).name)),
      warnings: ids.some((twin) => isWeakLink(twin)) ? [kin.weakSiblings] : [],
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
    isProbable: births.some(({ date, person: { baptismProof, birthProof, proof } }) =>
      isWeakLevel(levelOf((date.isFromBaptism ? baptismProof : birthProof) ?? proof)),
    ),
    years: exactGap ?? last.date.year - first.date.year,
    younger: last.person,
  };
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
