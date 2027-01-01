import type { Recollection } from '#source/client/recollections/recollections';
import { family } from '#source/client/family/family-store';
import { lifeEvents } from '#source/client/family/life-events';
import { childIds, parentIds, partnerIds } from '#source/client/family/relatives';
import { birthPeriod, deathPeriod, marriagePeriod } from '#source/client/questions/periods';
import {
  AnswerShape,
  answerShapeOf,
  RecollectionKind,
} from '#source/client/recollections/recollection-kind';
import { decadeLabel, decadeText } from '#source/client/texts/recollection-texts';

const DECADE = 10;
const MAXIMUM_CITY_COUNT = 4;
const MAXIMUM_DECADE_COUNT = 6;
const MINIMUM_DECADE_COUNT = 2;
const periodReaders = {
  [RecollectionKind.BIRTH]: birthPeriod,
  [RecollectionKind.BIRTHDAY]: null,
  [RecollectionKind.BIRTHPLACE]: null,
  [RecollectionKind.DEATH]: deathPeriod,
  [RecollectionKind.PARENTS]: null,
  [RecollectionKind.WEDDING]: marriagePeriod,
  [RecollectionKind.WEDDING_PLACE]: null,
} satisfies Record<RecollectionKind, unknown>;

export function answerChoices({ kind, people }: Recollection): ReadonlyArray<AnswerChoice> {
  switch (answerShapeOf(kind)) {
    case AnswerShape.CITY:
      return cityChoices(people);
    case AnswerShape.DAY:
    case AnswerShape.PARENTS:
      return [];
    case AnswerShape.YEAR:
      return decadeChoices(kind, people);
  }
}

function cityChoices(people: ReadonlyArray<string>): ReadonlyArray<AnswerChoice> {
  const close = people.flatMap((id) => [id, partnerIds(id), childIds(id), parentIds(id)].flat());
  const counts = new Map<string, number>();
  for (const { placeId } of [...new Set(close)].flatMap((id) => lifeEvents(id))) {
    const { area, name, state } = family().places[placeId] ?? {};
    if (area == null && name != null && state != null) {
      const city = `${name}/${state}`;
      counts.set(city, (counts.get(city) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([city, count]) => ({ city, count }))
    .toSorted((one, other) => other.count - one.count)
    .slice(0, MAXIMUM_CITY_COUNT)
    .map(({ city }) => ({ label: city, text: city }));
}

function decadeChoices(
  kind: RecollectionKind,
  people: ReadonlyArray<string>,
): ReadonlyArray<AnswerChoice> {
  const [period = null] = people.flatMap((id) => periodReaders[kind]?.(id) ?? []);
  if (period == null) {
    return [];
  }
  const first = Math.floor(period.from / DECADE);
  const count = Math.floor(period.to / DECADE) - first + 1;
  return count > MAXIMUM_DECADE_COUNT || count < MINIMUM_DECADE_COUNT
    ? []
    : Array.from({ length: count }, (_entry, index) => {
        const year = (first + index) * DECADE;
        return { label: decadeLabel(year), text: decadeText(year) };
      });
}

export type AnswerChoice = { label: string; text: string };
