import type { Inquiry, InquiryStep, Search } from '#source/client/family/family-types';
import { SearchOutcome } from '#source/client/family/family-types';

export function inquiryOf(
  steps: ReadonlyArray<InquiryStep>,
  change: Partial<Inquiry> = {},
): Inquiry {
  return {
    id: 'harbour',
    institution: 'Harbour Archive',
    nextStep: 'Wait for the clerk',
    personIds: ['grandfather'],
    steps,
    topic: 'Birth of Rui',
    ...change,
  };
}

export function searchOf(change: Partial<Search> = {}): Search {
  return {
    createdAt: '2026-03-10T12:00:00Z',
    outcome: SearchOutcome.EMPTY,
    personIds: ['grandfather'],
    place: 'Lake parish',
    text: 'Read every page.',
    ...change,
  };
}
