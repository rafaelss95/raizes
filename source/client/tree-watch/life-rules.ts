import type { TreeAlert } from '#source/client/tree-watch/alert-types';
import type { KnownLife } from '#source/client/tree-watch/known-life';
import { AlertKind, SideKind } from '#source/client/tree-watch/alert-types';
import { yearsBetween } from '#source/client/tree-watch/date-range';
import { foundAlert } from '#source/client/tree-watch/found-alert';
import { dateless, middleYears, sideOf } from '#source/client/tree-watch/known-life';

const LONGEST_LIFE_IN_YEARS = 105;
const YOUNGEST_MARRIAGE_IN_YEARS = 14;

export function lifeAlerts(life: KnownLife, today: number): ReadonlyArray<TreeAlert> {
  return [orderAlerts(life), marriageAlerts(life), longLifeAlerts(life, today)].flat();
}

function longLifeAlerts(
  { bornIn, death, person }: KnownLife,
  today: number,
): ReadonlyArray<TreeAlert> {
  if (bornIn == null || (person.isDeceased === true && death == null)) {
    return [];
  }
  const { earliest, latest } = death?.range ?? { earliest: today, latest: today };
  if (yearsBetween(bornIn.range.latest, earliest) <= LONGEST_LIFE_IN_YEARS) {
    return [];
  }
  const age = middleYears(bornIn.range, { earliest, latest });
  const missing = { range: dateless, side: sideOf(SideKind.STILL_ALIVE, person.id, '') };
  return death == null
    ? [foundAlert(AlertKind.MISSING_DEATH, [person.id], [bornIn, missing], age)]
    : [foundAlert(AlertKind.LONG_LIFE, [person.id], [bornIn, death], age)];
}

function marriageAlerts({ bornIn, marriages, person }: KnownLife): ReadonlyArray<TreeAlert> {
  if (bornIn == null) {
    return [];
  }
  return marriages.flatMap((marriage) => {
    const oldest = yearsBetween(bornIn.range.earliest, marriage.range.latest);
    const isAfterBirth = marriage.range.latest >= bornIn.range.earliest;
    return isAfterBirth && oldest < YOUNGEST_MARRIAGE_IN_YEARS
      ? [
          foundAlert(
            AlertKind.EARLY_MARRIAGE,
            [person.id],
            [bornIn, marriage],
            middleYears(bornIn.range, marriage.range),
          ),
        ]
      : [];
  });
}

function orderAlerts({
  baptism,
  birth,
  death,
  marriages,
  person,
}: KnownLife): ReadonlyArray<TreeAlert> {
  const start = birth ?? baptism;
  const pairs = [
    { first: birth, second: baptism },
    { first: start, second: death },
    marriages.map((marriage) => ({ first: start, second: marriage })),
    marriages.map((marriage) => ({ first: marriage, second: death })),
  ].flat();
  return pairs.flatMap(({ first, second }) =>
    first != null && second != null && second.range.latest < first.range.earliest
      ? [foundAlert(AlertKind.WRONG_ORDER, [person.id], [first, second])]
      : [],
  );
}
