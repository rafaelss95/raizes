import type { Person } from '#source/client/family/family-types';
import { isKnownPerson, personOf } from '#source/client/family/family-store';
import { RelationshipKind } from '#source/client/family/family-types';
import { childIds, parentIds, partnerIds } from '#source/client/family/relatives';
import { birthPeriod, deathPeriod } from '#source/client/questions/periods';
import { readFactDate } from '#source/client/scenes/timeline/timeline-facts';
import { recollectionPatterns } from '#source/client/texts/recollection-texts';

const ADULT_AGE = 18;
const MOURNING_YEAR_COUNT = 5;

export function isInMourning(id: string, today: Date): boolean {
  return [parentIds(id), childIds(id), partnerIds(id)].flat().some((closeId) => {
    const { death, shortDeath } = personOf(closeId);
    const date = readFactDate(death, shortDeath);
    return (
      date != null &&
      new Date(date.year + 1, Math.max(date.month - 1, 0), Math.max(date.day, 1)) > today
    );
  });
}

export function isTender({ id, isDeceased, isPlaceholder }: Person, today: Date): boolean {
  if (isPlaceholder === true) {
    return true;
  } else if (isDeceased !== true) {
    return false;
  }
  const death = deathPeriod(id);
  const birth = birthPeriod(id);
  const isRecent = death == null || death.to >= today.getFullYear() - MOURNING_YEAR_COUNT;
  return isRecent || (birth != null && death.to - birth.from < ADULT_AGE);
}

export function hasTenderParentage({
  father,
  isMotherUndisclosed,
  mother,
  notes,
}: Person): boolean {
  return (
    isMotherUndisclosed === true ||
    isKnownPerson(father) !== isKnownPerson(mother) ||
    notes.some((note) => recollectionPatterns.undeclaredParent.test(note))
  );
}

export function onlyMarriage(person: Person, today: Date): Person | null {
  const [partnerId, ...others] = partnerIds(person.id);
  if (partnerId == null || others.length > 0) {
    return null;
  }
  const partner = personOf(partnerId);
  const couple = [person, partner];
  const isPlain = couple.every(
    (one) =>
      hasOneSpouse(one) &&
      !isTender(one, today) &&
      childIds(one.id).every((child) => isChildOf(child, couple)),
  );
  return isPlain ? partner : null;
}

function hasOneSpouse({ hasClosedMarriages, id, relationships }: Person): boolean {
  const isSpouse = relationships.every(({ kind }) => kind === RelationshipKind.SPOUSE);
  return (
    hasClosedMarriages !== true &&
    isSpouse &&
    relationships.length <= 1 &&
    partnerIds(id).length === 1
  );
}

function isChildOf(childId: string, couple: ReadonlyArray<Person>): boolean {
  const { father, mother } = personOf(childId);
  return couple.every(({ id }) => id === father || id === mother);
}
