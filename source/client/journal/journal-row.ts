import type { ChipTone } from '#source/client/design-system/tone-chip';

export type JournalChip = { text: string; tone: ChipTone };

export type JournalRow = {
  address?: string;
  chip: JournalChip | null;
  details: ReadonlyArray<readonly [string, string]>;
  inquiryId?: string;
  text: string;
  title: string;
};
