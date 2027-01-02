import type { Mock } from 'vitest';
import { vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';

export function watchSuggestionOpening(): Mock<OpenSuggestion> {
  const openSuggestion = vi.fn<OpenSuggestion>();
  registerPageActions({ openSuggestion });
  return openSuggestion;
}

type OpenSuggestion = (personId: string | null) => void;
