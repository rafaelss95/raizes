import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Inquiry, InquiryStep, Search } from '#source/client/family/family-types';
import { InquiryStepKind, SearchOutcome } from '#source/client/family/family-types';
import { daysSince } from '#source/client/journal/inquiry-status';
import { outcomeTexts, stepTexts } from '#source/client/texts/journal-texts';

const DAY_KEY_LANGUAGE = 'sv-SE';

export function journalDays(
  inquiries: ReadonlyArray<Inquiry>,
  searches: ReadonlyArray<Search>,
  now: Date,
): ReadonlyArray<JournalDay> {
  const steps = inquiries.flatMap((inquiry) => inquiry.steps.map((step) => ({ inquiry, step })));
  const searchesByDay = Map.groupBy(searches, ({ createdAt }) => dayKey(createdAt));
  const stepsByDay = Map.groupBy(steps, ({ step }) => step.date);
  const keys = new Set([[...searchesByDay.keys()], [...stepsByDay.keys()]].flat());
  return [...keys]
    .toSorted((one, other) => other.localeCompare(one))
    .flatMap((key) => {
      const day = instantOrNull(`${key}T12:00:00Z`);
      return day == null
        ? []
        : [
            {
              day,
              dayCount: daysSince(key, now),
              ...dayParts(searchesByDay.get(key) ?? [], stepsByDay.get(key) ?? []),
            },
          ];
    });
}

function dayKey(createdAt: string): string {
  return instantOrNull(createdAt)?.toLocaleDateString(DAY_KEY_LANGUAGE) ?? '';
}

function dayParts(searches: ReadonlyArray<Search>, steps: ReadonlyArray<SentStep>): DayParts {
  const listed = searches.toSorted((one, other) => other.createdAt.localeCompare(one.createdAt));
  const foldedOutcomes = new Set([SearchOutcome.ASKED, SearchOutcome.EMPTY]);
  return {
    asked: listed.filter(({ outcome }) => outcome === SearchOutcome.ASKED),
    emptySearches: listed.filter(({ outcome }) => outcome === SearchOutcome.EMPTY),
    notes: [
      listed.flatMap((search) => (foldedOutcomes.has(search.outcome) ? [] : [searchNote(search)])),
      steps.flatMap((taken) => (isSent(taken) ? [] : [stepNote(taken)])),
    ].flat(),
    sent: steps.filter((taken) => isSent(taken)),
  };
}

function isSent({ step }: SentStep): boolean {
  return step.kind === InquiryStepKind.SENT;
}

function searchNote({ address = '', outcome, place = '', text, title = '' }: Search): JournalNote {
  const heading = title || place;
  const isFound = outcome === SearchOutcome.FOUND;
  return {
    address,
    isFound,
    text,
    title:
      isFound || heading.length === 0
        ? heading || outcomeTexts[outcome]
        : `${outcomeTexts[outcome]}: ${heading}`,
  };
}

function stepNote({ inquiry, step }: SentStep): JournalNote {
  return {
    address: '',
    isFound: step.kind === InquiryStepKind.FOUND,
    text: step.text ?? '',
    title: `${inquiry.institution}: ${stepTexts[step.kind].toLowerCase()}`,
  };
}

type DayParts = {
  asked: ReadonlyArray<Search>;
  emptySearches: ReadonlyArray<Search>;
  notes: ReadonlyArray<JournalNote>;
  sent: ReadonlyArray<SentStep>;
};

export type JournalDay = DayParts & JournalMoment;

type JournalMoment = { day: Date; dayCount: number };

type JournalNote = { address: string; isFound: boolean; text: string; title: string };

type SentStep = { inquiry: Inquiry; step: InquiryStep };
