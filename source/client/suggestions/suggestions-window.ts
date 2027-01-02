import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { SuggestionsScreen } from '#source/client/features/suggestions/suggestions-screen';
import { openSuggestions } from '#source/client/suggestions/review-flow';
import { registerScreen } from '#source/client/windows/register-screen';

export function startSuggestions(): void {
  registerPageActions({ openSuggestions });
  registerScreen({ name: WindowName.SUGGESTIONS, screen: SuggestionsScreen });
}
