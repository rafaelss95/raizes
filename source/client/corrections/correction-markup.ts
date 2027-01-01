import type { ChangedPart } from '#source/client/corrections/changed-part';
import type { TextPart } from '#source/client/family/document-text';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { adminBadgeHtml } from '#source/client/access/admin-badge';
import { changedPart } from '#source/client/corrections/changed-part';
import { escapedHtml } from '#source/client/page/dom';
import {
  correctionTexts,
  correctionTitle,
  lineRulesOf,
  suggestedByText,
} from '#source/client/texts/correction-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const NAME_LENGTH = 80;
const NOTE_LENGTH = 1000;
const TEXT_LENGTH = 6000;

export function comparisonHtml(current: string, suggested: string): string {
  return `<div class="correction-texts">${textHtml(correctionTexts.current, changedPart(current, suggested))}${textHtml(correctionTexts.suggested, changedPart(suggested, current))}</div>`;
}

export function correctionBodyHtml(correction: ShownCorrection): string {
  const { current, isDirect, part, suggestion, text, title } = correction;
  const field = `<label class="field-label">${suggestion == null ? correctionTexts.written : correctionTexts.suggested}<textarea class="correction-message ui-textarea" data-element="correction-message" maxlength="${String(TEXT_LENGTH)}">${escapedHtml(text)}</textarea></label>`;
  const compared =
    suggestion == null
      ? field
      : `<div class="correction-texts">${textHtml(correctionTexts.current, changedPart(current, text), ' data-element="correction-current"')}${field}</div>`;
  const note = `<label class="field-label">${correctionTexts.note}<textarea class="ui-textarea correction-note" data-element="correction-note" maxlength="${String(NOTE_LENGTH)}"></textarea></label>`;
  return [
    '<form class="correction-form" data-element="correction-form" id="correction-form" novalidate>',
    suggestion == null ? '' : `<b>${escapedHtml(suggestedByText(suggestion.authorName))}</b>`,
    `<p class="hint">${escapedHtml(title)}</p>`,
    compared,
    lineHintHtml(part) ?? '',
    isDirect ? '' : senderHtml(),
    suggestion?.hasSender === true ? note : '',
    '<div aria-live="polite" class="suggestion-message" data-element="correction-status" role="status"></div>',
    '</form>',
  ].join('');
}

export function correctionFootHtml(isDirect: boolean, hasSuggestion: boolean): string {
  const directText = hasSuggestion ? correctionTexts.approve : correctionTexts.save;
  const text = isDirect ? directText : correctionTexts.send;
  return `<div class="sheet-foot"><button class="button primary" data-element="correction-send" form="correction-form" type="submit">${text}</button></div>`;
}

export function correctionHeadHtml(part: TextPart): string {
  return `<h2 class="window-title">${correctionTitle(part)}</h2>${adminBadgeHtml()}`;
}

export function markedHtml({ changed, end, start }: ChangedPart): string {
  const mark =
    changed.length === 0 ? '' : `<mark class="changed-text">${escapedHtml(changed)}</mark>`;
  return `${escapedHtml(start)}${mark}${escapedHtml(end)}`;
}

function lineHintHtml(part: TextPart): string | null {
  const rules = lineRulesOf(part);
  return rules == null ? null : `<p class="hint">${rules.hint}</p>`;
}

function senderHtml(): string {
  return `<div class="sender-field suggestion-field"><span id="correction-sender-label">${pageCopy.yourName}</span><select class="ui-select" aria-labelledby="correction-sender-label" data-element="correction-sender"></select></div><label class="field-label other-sender" data-element="correction-sender-other-field" hidden>${pageCopy.writeYourName}<input autocomplete="name" class="ui-input" data-element="correction-sender-other" maxlength="${String(NAME_LENGTH)}" type="text" /></label><button class="change-name" data-element="correction-change-name" hidden type="button">${pageCopy.changeName}</button>`;
}

function textHtml(title: string, part: ChangedPart, attribute = ''): string {
  return `<section><h3 class="correction-title">${title}</h3><p class="correction-text"${attribute}>${markedHtml(part)}</p></section>`;
}

export type ShownCorrection = {
  current: string;
  isDirect: boolean;
  part: TextPart;
  suggestion: FamilySuggestion | null;
  text: string;
  title: string;
};
