import { escapedHtml } from '#source/client/page/dom';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';

export function retryHtml(failure: string): string {
  return `<div class="sheet-message"><p>${escapedHtml(failure)}</p><button class="button" data-retry type="button">${suggestionsTexts.retry}</button></div>`;
}
