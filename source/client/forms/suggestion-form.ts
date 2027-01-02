import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { SuggestionScreen } from '#source/client/features/forms/suggestion-screen';
import { beginSuggestion, canSuggest, openSuggestion } from '#source/client/forms/suggestion-flow';
import { registerScreen } from '#source/client/windows/register-screen';

export function startSuggestionForm(): void {
  registerPageActions({ openSuggestion });
  registerScreen({
    canOpen: canSuggest,
    name: WindowName.SUGGESTION,
    screen: SuggestionScreen,
    shownValue: beginSuggestion,
  });
}
