import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Discovery } from '#source/client/family/family-types';
import type { RecordedFamily } from '#source/family-file/recorded-family';
import type { StoredPerson } from '#source/family-file/stored-family';
import { DocumentFactKind } from '#source/client/family/document-record';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { listedText } from '#source/client/texts/joined-text';
import { FeastDay, recordedTexts } from '#source/client/texts/recorded-texts';

const CENTURY_YEARS = 100;
const DATE_PATTERN = /^(?<day>\d{2})\/(?<month>\d{2})\/(?<year>\d{4})/u;
const DAY_MILLISECONDS = 86_400_000;
const DRIFT_CENTURIES = 25;
const DRIFT_START = 8;
const DRIFT_STEP_CENTURIES = 3;
const EQUINOX_DAY = 21;
const LATE_MOON_YEAR = 10;
const LEAP_CENTURIES = 4;
const MARCH_INDEX = 2;
const MOON_CYCLE_YEARS = 19;
const MOON_DAYS = 30;
const MOON_START_DAYS = 15;
const WEEK_DAYS = 7;
const { feast, feasts } = recordedTexts;
const fixedFeasts = [
  ['06/01', FeastDay.EPIPHANY],
  ['02/02', FeastDay.PURIFICATION],
  ['19/03', FeastDay.JOSEPH],
  ['13/06', FeastDay.ANTHONY],
  ['24/06', FeastDay.JOHN],
  ['29/06', FeastDay.PETER],
  ['16/07', FeastDay.CARMEL],
  ['26/07', FeastDay.ANNE],
  ['15/08', FeastDay.ASSUMPTION],
  ['24/09', FeastDay.MERCY],
  ['29/09', FeastDay.MICHAEL],
  ['07/10', FeastDay.ROSARY],
  ['01/11', FeastDay.ALL_SAINTS],
  ['08/12', FeastDay.CONCEPTION],
  ['13/12', FeastDay.LUCY],
  ['25/12', FeastDay.CHRISTMAS],
] as const;
const ASCENSION_DAYS = 39;
const PENTECOST_DAYS = 49;
const movableFeasts = [
  [0, FeastDay.EASTER],
  [ASCENSION_DAYS, FeastDay.ASCENSION],
  [PENTECOST_DAYS, FeastDay.PENTECOST],
] as const;

export function feastDiscoveries(recorded: RecordedFamily): ReadonlyArray<Discovery> {
  const born = recorded.stored.people.flatMap((person) => {
    const [date] = DATE_PATTERN.exec(person.birth ?? '') ?? [];
    const day =
      date == null ? undefined : feastsOn(date).find((each) => isNamedAfter(person, each));
    return person.isDeceased === true && date != null && day != null ? [{ date, day, person }] : [];
  });
  return [...groupedBy(born, ({ date }) => date)].flatMap(([date, group]) => {
    const [first] = group;
    return first == null
      ? []
      : [
          feastDiscovery(
            date,
            first.day,
            group.map(({ person }) => person),
            recorded,
          ),
        ];
  });
}

export function easterOf(year: number): Date {
  const moon = paschalMoonOf(year);
  moon.setUTCDate(moon.getUTCDate() + WEEK_DAYS - moon.getUTCDay());
  return moon;
}

function paschalMoonOf(year: number): Date {
  const century = Math.floor(year / CENTURY_YEARS);
  const moonYear = year % MOON_CYCLE_YEARS;
  const skippedLeapDays = century - Math.floor(century / LEAP_CENTURIES);
  const moonDrift = Math.floor(
    (century - Math.floor((century + DRIFT_START) / DRIFT_CENTURIES) + 1) / DRIFT_STEP_CENTURIES,
  );
  const age =
    (MOON_CYCLE_YEARS * moonYear + skippedLeapDays - moonDrift + MOON_START_DAYS) % MOON_DAYS;
  const isLate = age + (moonYear > LATE_MOON_YEAR ? 1 : 0) >= MOON_DAYS - 1;
  return new Date(Date.UTC(year, MARCH_INDEX, EQUINOX_DAY + age - (isLate ? 1 : 0)));
}

function birthDocumentsOf(
  { id }: StoredPerson,
  { documents }: RecordedFamily,
): ReadonlyArray<string> {
  return documents.flatMap(({ id: documentId, record }) => {
    const citedIds = new Set(
      record.people.flatMap((cited) => (cited.match?.personId === id ? [cited.id] : [])),
    );
    const isBirth = record.facts.some(
      ({ kind, of }) => kind === DocumentFactKind.BIRTH && of != null && citedIds.has(of),
    );
    return isBirth ? [documentId] : [];
  });
}

function feastDiscovery(
  date: string,
  day: FeastDay,
  people: ReadonlyArray<StoredPerson>,
  recorded: RecordedFamily,
): Discovery {
  const { name, note } = feasts[day];
  const names = people.map((person) => person.name);
  return {
    documentIds: [...new Set(people.flatMap((person) => birthDocumentsOf(person, recorded)))],
    id: `feast-${people.map(({ id }) => id).join('-')}`,
    label: feast.label(names.length),
    personIds: people.map(({ id }) => id),
    text: [feast.birth(names, date, name), note ?? [], feast.guess(names.length)].flat().join(' '),
    title: listedText(names),
    topic: DiscoveryTopic.KIN,
    warning: feast.warning,
  };
}

function feastsOn(date: string): ReadonlyArray<FeastDay> {
  const { day = '', month = '', year = '' } = DATE_PATTERN.exec(date)?.groups ?? {};
  const moment = Date.UTC(numberFrom(year), numberFrom(month) - 1, numberFrom(day));
  const sinceEaster = (moment - easterOf(numberFrom(year)).getTime()) / DAY_MILLISECONDS;
  return [
    fixedFeasts.flatMap(([when, name]) => (when === `${day}/${month}` ? [name] : [])),
    movableFeasts.flatMap(([days, name]) => (days === sinceEaster ? [name] : [])),
  ].flat();
}

function isNamedAfter({ name }: StoredPerson, day: FeastDay): boolean {
  return feasts[day].words.test(name);
}
