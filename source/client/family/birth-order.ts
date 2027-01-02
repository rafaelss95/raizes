import { momentIn, yearOf } from '#source/client/family/written-moment';

const DAYS_IN_LONGEST_MONTH = 31;
const DAYS_IN_LONGEST_YEAR = 372;

export function inBirthOrder<T extends BornPerson>(people: ReadonlyArray<T>): ReadonlyArray<T> {
  const places = people.map((person) => ({ person, place: birthPlaceInTime(person) }));
  return places
    .toSorted((one, other) => (one.place === other.place ? 0 : one.place - other.place))
    .map(({ person }) => person);
}

function birthPlaceInTime({ baptism, birth }: BornPerson): number {
  const moment = momentIn(birth) ?? momentIn(baptism);
  if (moment == null) {
    return Infinity;
  }
  const { day, month } = moment.start;
  return yearOf(moment) * DAYS_IN_LONGEST_YEAR + month * DAYS_IN_LONGEST_MONTH + day;
}

type BornPerson = { baptism?: string; birth?: string };
