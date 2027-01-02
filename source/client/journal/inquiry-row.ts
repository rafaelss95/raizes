import type { Inquiry } from '#source/client/family/family-types';
import type { JournalChip, JournalRow } from '#source/client/journal/journal-row';
import { ChipTone } from '#source/client/design-system/tone-chip';
import { daysSince, isClosed } from '#source/client/journal/inquiry-status';
import { closedTexts, journalTexts, waitingText } from '#source/client/texts/journal-texts';

export function inquiryChip(inquiry: Inquiry, now: Date): JournalChip | null {
  const last = inquiry.steps.at(-1);
  if (last == null) {
    return null;
  }
  return isClosed(inquiry)
    ? { text: closedTexts[last.kind], tone: ChipTone.QUIET }
    : { text: waitingText(daysSince(last.date, now)), tone: ChipTone.WAITING };
}

export function inquiryRow(inquiry: Inquiry, now: Date): JournalRow {
  const { id, institution, nextStep, topic } = inquiry;
  return {
    chip: inquiryChip(inquiry, now),
    details: isClosed(inquiry) ? [] : [[journalTexts.now, nextStep]],
    inquiryId: id,
    text: topic,
    title: institution,
  };
}
