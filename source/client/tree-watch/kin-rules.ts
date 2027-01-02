import type { TreeAlert } from '#source/client/tree-watch/alert-types';
import type { KnownLife } from '#source/client/tree-watch/known-life';
import { AlertKind } from '#source/client/tree-watch/alert-types';
import { overlaps, yearsBetween } from '#source/client/tree-watch/date-range';
import { foundAlert } from '#source/client/tree-watch/found-alert';
import { middleYears } from '#source/client/tree-watch/known-life';

const DAYS_IN_MONTH = 30;
const LEAST_DAYS_BETWEEN_BIRTHS = 230;
const LONGEST_BIRTH_IN_DAYS = 2;
const PREGNANCY_IN_DAYS = 300;
const fatherAges = { oldest: 80, youngest: 14 };
const motherAges = { oldest: 50, youngest: 14 };

export function coupleAlerts(
  life: KnownLife,
  lives: ReadonlyMap<string, KnownLife>,
): ReadonlyArray<TreeAlert> {
  const { person } = life;
  const partner = onlyPartner(life, lives);
  const [own] = life.marriages;
  const [ofPartner] = partner?.marriages ?? [];
  if (own == null || ofPartner == null || overlaps(own.range, ofPartner.range)) {
    return [];
  }
  const { id: partnerId } = ofPartner.side.subject;
  return own.range.earliest < ofPartner.range.earliest
    ? [foundAlert(AlertKind.MARRIAGE_DATES, [person.id, partnerId], [own, ofPartner])]
    : [];
}

export function parentAlerts(
  child: KnownLife,
  lives: ReadonlyMap<string, KnownLife>,
): ReadonlyArray<TreeAlert> {
  const father = lives.get(child.person.father ?? '');
  const mother = lives.get(child.person.mother ?? '');
  return [
    father == null ? [] : ageAlerts(child, father, fatherAges),
    mother == null ? [] : ageAlerts(child, mother, motherAges),
    father == null ? [] : deathAlerts(child, father, PREGNANCY_IN_DAYS),
    mother == null ? [] : deathAlerts(child, mother, 0),
  ].flat();
}

export function siblingAlerts(lives: ReadonlyArray<KnownLife>): ReadonlyArray<TreeAlert> {
  const byMother = Map.groupBy(
    lives.filter(({ person }) => person.mother != null),
    ({ person }) => person.mother,
  );
  return [...byMother.values()].flatMap((siblings) =>
    siblings.flatMap((one, index) =>
      siblings.slice(index + 1).flatMap((other) => gapAlerts(one, other)),
    ),
  );
}

function ageAlerts(
  child: KnownLife,
  parent: KnownLife,
  ages: ParentAges,
): ReadonlyArray<TreeAlert> {
  if (child.bornIn == null || parent.bornIn == null) {
    return [];
  }
  const { range: born } = child.bornIn;
  const { range: parentBorn } = parent.bornIn;
  const kind =
    yearsBetween(parentBorn.earliest, born.latest) < ages.youngest
      ? AlertKind.YOUNG_PARENT
      : AlertKind.OLD_PARENT;
  const isOdd =
    kind === AlertKind.YOUNG_PARENT || yearsBetween(parentBorn.latest, born.earliest) > ages.oldest;
  return isOdd
    ? [
        foundAlert(
          kind,
          [parent.person.id, child.person.id],
          [parent.bornIn, child.bornIn],
          middleYears(parentBorn, born),
        ),
      ]
    : [];
}

function deathAlerts(
  child: KnownLife,
  { death, person }: KnownLife,
  slack: number,
): ReadonlyArray<TreeAlert> {
  return child.bornIn != null &&
    death != null &&
    child.bornIn.range.earliest > death.range.latest + slack
    ? [foundAlert(AlertKind.CHILD_AFTER_DEATH, [child.person.id, person.id], [death, child.bornIn])]
    : [];
}

function onlyPartner(
  { person }: KnownLife,
  lives: ReadonlyMap<string, KnownLife>,
): KnownLife | null {
  const [relationship, ...others] = person.relationships;
  const partner = lives.get(relationship?.partnerId ?? '') ?? null;
  const [back, ...othersOfPartner] = partner?.person.relationships ?? [];
  const isOnly = others.length + othersOfPartner.length === 0;
  return isOnly && back?.partnerId === person.id ? partner : null;
}

function gapAlerts(one: KnownLife, other: KnownLife): ReadonlyArray<TreeAlert> {
  if (one.birth == null || other.birth == null) {
    return [];
  }
  const [first, second] =
    one.birth.range.earliest <= other.birth.range.earliest
      ? [one.birth, other.birth]
      : [other.birth, one.birth];
  const shortest = second.range.earliest - first.range.latest;
  const longest = second.range.latest - first.range.earliest;
  return shortest > LONGEST_BIRTH_IN_DAYS && longest < LEAST_DAYS_BETWEEN_BIRTHS
    ? [
        foundAlert(
          AlertKind.CLOSE_SIBLINGS,
          [first.side.subject.id, second.side.subject.id],
          [first, second],
          Math.floor(longest / DAYS_IN_MONTH),
        ),
      ]
    : [];
}

type ParentAges = { oldest: number; youngest: number };
