import type { ReactNode } from 'react';
import { MessageStatus, MessageTone } from '#source/client/design-system/message';
import { statusText } from '#source/client/texts/suggestions-texts';
import { SuggestionStatus } from '#source/infrastructure/wire-format';

const tones = {
  [SuggestionStatus.ADDED]: MessageTone.ACCENT,
  [SuggestionStatus.APPROVED]: MessageTone.ACCENT,
  [SuggestionStatus.PENDING]: MessageTone.ACCENT,
  [SuggestionStatus.REFUSED]: MessageTone.QUIET,
  [SuggestionStatus.REVIEWED]: MessageTone.ACCENT,
  [SuggestionStatus.WAITING]: MessageTone.WAITING,
} satisfies Record<SuggestionStatus, MessageTone>;

export function StatusLine({ isReviewer, status }: StatusLineProps): ReactNode {
  return <MessageStatus tone={tones[status]}>{statusText(status, isReviewer)}</MessageStatus>;
}

type StatusLineProps = { isReviewer: boolean; status: SuggestionStatus };
