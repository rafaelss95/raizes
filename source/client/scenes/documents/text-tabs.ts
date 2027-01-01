import type { FamilyDocument, OldWord, TodayText } from '#source/client/family/family-types';
import { TextPart } from '#source/client/family/document-text';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { sentenceHtml } from '#source/client/scenes/documents/text-places';
import { documentTexts, textTabName } from '#source/client/texts/documents-texts';

const tabParts = [TextPart.TRANSCRIPTION, TextPart.TODAY] as const;

export function chooseTextTab(chosen: TextPart): void {
  const isToday = chosen === TextPart.TODAY;
  const today = elementOf('document-today', HTMLElement);
  today.hidden = !isToday;
  today.classList.toggle('showing-today', isToday);
  elementOf('document-original', HTMLElement).hidden = isToday;
  elementOf('today-tools', HTMLElement).hidden = !isToday;
  elementOf('transcription-tools', HTMLElement).hidden = isToday;
  for (const tab of elementOf('text-tabs', HTMLElement).querySelectorAll<HTMLElement>(
    '[data-text-tab]',
  )) {
    tab.setAttribute('aria-pressed', String(tab.dataset.textTab === chosen));
  }
}

export function showTextTabs({ passages, todayText }: FamilyDocument): void {
  const hasText = passages.length > 0;
  const tabs = elementOf('text-tabs', HTMLElement);
  tabs.hidden = todayText == null;
  tabs.innerHTML = tabParts.map((part) => tabHtml(part)).join('');
  elementOf('document-today', HTMLElement).innerHTML =
    todayText == null ? '' : todayHtml(todayText);
  elementOf('partial-note', HTMLElement).hidden = todayText?.isPartial !== true;
  elementOf('text-heading', HTMLElement).hidden = !hasText;
  elementOf('transcription-heading', HTMLElement).hidden = !hasText || todayText != null;
  chooseTextTab(TextPart.TRANSCRIPTION);
}

export function shownTextPart({ passages }: FamilyDocument): TextPart {
  if (passages.length === 0) {
    return TextPart.SUMMARY;
  }
  const isToday = elementOf('today-tools', HTMLElement).hidden === false;
  return isToday ? TextPart.TODAY : TextPart.TRANSCRIPTION;
}

function tabHtml(part: TextPart): string {
  return `<button aria-pressed="false" class="text-tab" data-text-tab="${part}" type="button">${textTabName(part)}</button>`;
}

function termsHtml(terms: ReadonlyArray<OldWord>): string {
  const rows = terms.map(
    ({ meaning, term }) =>
      `<div><dt class="old-word">${escapedHtml(term)}</dt><dd class="old-word-meaning">${escapedHtml(meaning)}</dd></div>`,
  );
  return rows.length === 0
    ? ''
    : `<section class="old-words"><h4 class="old-words-title">${documentTexts.oldWords}</h4><dl class="old-words-list">${rows.join('')}</dl></section>`;
}

function todayHtml({ sentences, terms = [] }: TodayText): string {
  const written = sentences.map(({ places, text }) => sentenceHtml(text, places));
  return `<p class="today-sentences">${written.join(' ')}</p>${termsHtml(terms)}`;
}
