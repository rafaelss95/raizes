import type { Search } from '#source/client/family/family-types';
import type { JournalRow } from '#source/client/journal/journal-row';
import { ChipTone } from '#source/client/design-system/tone-chip';
import { SearchOutcome } from '#source/client/family/family-types';
import { journalTexts, outcomeTexts, untitledTexts } from '#source/client/texts/journal-texts';

const HINT_PLACE_COUNT = 3;
const toneOfOutcome = {
  [SearchOutcome.ASKED]: ChipTone.WAITING,
  [SearchOutcome.CLUE]: ChipTone.WAITING,
  [SearchOutcome.DISCARDED]: ChipTone.QUIET,
  [SearchOutcome.EMPTY]: ChipTone.QUIET,
  [SearchOutcome.FOUND]: ChipTone.FOUND,
} satisfies Record<SearchOutcome, ChipTone>;

export function placesHint(searches: ReadonlyArray<Search>): string {
  return [...new Set(searches.map((search) => searchTitle(search)))]
    .slice(0, HINT_PLACE_COUNT)
    .join(', ');
}

export function searchRow(search: Search): JournalRow {
  const { address = '', names = [], outcome, text, years = '' } = search;
  return {
    address,
    chip: { text: outcomeTexts[outcome], tone: toneOfOutcome[outcome] },
    details: [
      [journalTexts.years, years],
      [journalTexts.names, names.join(', ')],
    ],
    text,
    title: searchTitle(search),
  };
}

function searchTitle({ outcome, place = '', title = '' }: Search): string {
  return title || place || untitledTexts[outcome];
}
