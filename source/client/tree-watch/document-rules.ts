import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { TreeAlert } from '#source/client/tree-watch/alert-types';
import type { DateRange } from '#source/client/tree-watch/date-range';
import type { KnownFact, KnownLife } from '#source/client/tree-watch/known-life';
import { normalizedText } from '#source/client/family/names';
import { treeWatchWords } from '#source/client/texts/tree-watch-texts';
import { AlertKind, SideKind } from '#source/client/tree-watch/alert-types';
import {
  dayText,
  isExactDay,
  namedDay,
  overlaps,
  widened,
  yearsBefore,
} from '#source/client/tree-watch/date-range';
import { foundAlert } from '#source/client/tree-watch/found-alert';
import { documentSide } from '#source/client/tree-watch/known-life';

const AGE_SLACK_IN_YEARS = 2;
const NUMBER_PATTERN = /\d+/u;
const WORD_PATTERN = /[^a-z]+/u;
const readings = new Map<SideKind, DocumentReading>([
  [
    SideKind.BAPTISM,
    { factsOf: ({ baptism }): Facts => [baptism ?? []].flat(), hasAge: false, ownerCount: 1 },
  ],
  [
    SideKind.BIRTH,
    { factsOf: ({ birth }): Facts => [birth ?? []].flat(), hasAge: false, ownerCount: 1 },
  ],
  [
    SideKind.DEATH,
    { factsOf: ({ death }): Facts => [death ?? []].flat(), hasAge: true, ownerCount: 1 },
  ],
  [
    SideKind.MARRIAGE,
    { factsOf: ({ marriages }): Facts => marriages, hasAge: false, ownerCount: 2 },
  ],
]);

export function documentAlerts(
  document: FamilyDocument,
  lives: ReadonlyMap<string, KnownLife>,
): ReadonlyArray<TreeAlert> {
  const kind = treeWatchWords.factOfDocument(document.kind);
  const reading = readings.get(kind ?? SideKind.PERSON);
  const owners = document.ownerIds.flatMap((id) => lives.get(id) ?? []);
  if (reading == null || document.isClue === true) {
    return [];
  }
  const { factsOf, hasAge, ownerCount } = reading;
  const facts = owners.flatMap((life) => factsOf(life));
  const alerts = [
    dateAlerts(document, facts, owners),
    hasAge ? ageAlerts(document, owners) : [],
  ].flat();
  return alerts.length > 0 && isAbout(document, owners, ownerCount) ? alerts : [];
}

function ageAlerts(
  document: FamilyDocument,
  [owner]: ReadonlyArray<KnownLife>,
): ReadonlyArray<TreeAlert> {
  const age = writtenAge(document.modernText);
  const { bornIn, death, person } = owner ?? {};
  if (age == null || bornIn == null || death == null || person == null) {
    return [];
  }
  const born = {
    earliest: yearsBefore(death.range.earliest, age.years + 1),
    latest: yearsBefore(death.range.latest, age.years),
  };
  return overlaps(widened(born, AGE_SLACK_IN_YEARS), bornIn.range)
    ? []
    : [
        foundAlert(
          AlertKind.AGE_IN_DOCUMENT,
          [person.id],
          [bornIn, { range: born, side: documentSide(SideKind.AGE, document, age.text) }],
        ),
      ];
}

function dateAlerts(
  document: FamilyDocument,
  facts: ReadonlyArray<KnownFact>,
  owners: ReadonlyArray<KnownLife>,
): ReadonlyArray<TreeAlert> {
  const [fact] = facts;
  if (fact == null || !isExactDay(fact.range)) {
    return [];
  }
  const dates = writtenDays(document.modernText);
  const first = dates.find(({ year }) => year === document.year);
  const isTold = facts.some(({ range }) => dates.some((date) => overlaps(date, range)));
  if (first == null || isTold) {
    return [];
  }
  const side = documentSide(fact.side.kind, document, dayText(first));
  return [
    foundAlert(
      AlertKind.DATE_IN_DOCUMENT,
      owners.map(({ person }) => person.id),
      [fact, { range: first, side }],
    ),
  ];
}

function isAbout(
  { title }: FamilyDocument,
  owners: ReadonlyArray<KnownLife>,
  ownerCount: number,
): boolean {
  if (owners.length > 1) {
    return owners.length === ownerCount;
  }
  const [named = '', parents = ''] = normalizedText(title).split(',');
  const [firstName = ''] = normalizedText(owners.at(0)?.person.name ?? '').split(WORD_PATTERN);
  const hasName = (text: string): boolean => text.split(WORD_PATTERN).includes(firstName);
  return owners.length === ownerCount && hasName(named) && !hasName(parents);
}

function writtenAge(text: string): WrittenAge | null {
  const [found = null] = treeWatchWords.agePattern.exec(text) ?? [];
  const [years] = NUMBER_PATTERN.exec(found ?? '') ?? [];
  return found == null ? null : { text: found, years: numberFrom(years) };
}

function writtenDays(text: string): ReadonlyArray<WrittenDay> {
  return [...text.matchAll(treeWatchWords.datePattern)].flatMap(({ groups }) => {
    const { day = '', month = '', year = '' } = groups ?? {};
    const range = namedDay(day, month, year);
    return range == null ? [] : [{ ...range, year }];
  });
}

type DocumentReading = { factsOf: (life: KnownLife) => Facts; hasAge: boolean; ownerCount: number };

type Facts = ReadonlyArray<KnownFact>;

type WrittenAge = { text: string; years: number };

type WrittenDay = DateRange & WrittenYear;

type WrittenYear = { year: string };
