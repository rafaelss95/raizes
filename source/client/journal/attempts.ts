import type { Inquiry, Search } from '#source/client/family/family-types';
import type { Journal } from '#source/client/journal/journal-client';
import type { JournalRow } from '#source/client/journal/journal-row';
import { SearchOutcome } from '#source/client/family/family-types';
import { inquiryRow } from '#source/client/journal/inquiry-row';
import { isPending } from '#source/client/journal/inquiry-status';
import { searchRow } from '#source/client/journal/search-row';

export function attemptsOf(
  { inquiries, searches }: Journal,
  personIds: ReadonlyArray<string>,
  now: Date,
): Attempts {
  const wantedIds = new Set(personIds);
  const isAbout = (entry: Inquiry | Search): boolean =>
    entry.personIds.some((id) => wantedIds.has(id));
  const asked = inquiries.filter((inquiry) => isAbout(inquiry));
  const closed = asked.filter((inquiry) => inquiry.steps.length > 0 && !isPending(inquiry));
  const searched = searches
    .filter((search) => isAbout(search) && search.outcome !== SearchOutcome.ASKED)
    .toSorted((one, other) => other.createdAt.localeCompare(one.createdAt));
  return {
    expected: asked.flatMap((inquiry) => (isPending(inquiry) ? [inquiryRow(inquiry, now)] : [])),
    searched: [
      searched.map((search) => searchRow(search)),
      closed.map((inquiry) => inquiryRow(inquiry, now)),
    ].flat(),
  };
}

type Attempts = { expected: ReadonlyArray<JournalRow>; searched: ReadonlyArray<JournalRow> };
