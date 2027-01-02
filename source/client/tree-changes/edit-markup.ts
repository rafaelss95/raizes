import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { adminBadgeHtml } from '#source/client/access/admin-badge';
import { family } from '#source/client/family/family-store';
import { comparePeople } from '#source/client/family/people-list';
import { iconHtml } from '#source/client/icons/icon';
import { escapedHtml } from '#source/client/page/dom';
import { askedHtml } from '#source/client/suggestions/suggestions-markup';
import { shortPlaceText } from '#source/client/texts/place-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { suggestedHypothesis } from '#source/client/tree-changes/edit-context';
import { checkboxHtml, placesListHtml, selectHtml } from '#source/client/tree-changes/edit-fields';
import { SuggestionAction, SuggestionStatus } from '#source/infrastructure/wire-format';

export enum EditTab {
  DATA = 'data',
  HISTORY = 'history',
  RELATIVE = 'relative',
}

export const editTabs = Object.values(EditTab);
const tabTexts = {
  [EditTab.DATA]: treeChangesTexts.tabData,
  [EditTab.HISTORY]: treeChangesTexts.tabHistory,
  [EditTab.RELATIVE]: treeChangesTexts.tabRelative,
} satisfies Record<EditTab, string>;
const shownTabs = [EditTab.DATA, EditTab.RELATIVE, EditTab.HISTORY];

export function chooserHtml(suggestion: FamilySuggestion | null): string {
  const people = family()
    .people.toSorted(comparePeople)
    .map(({ id, name }) => [id, name] as const);
  const select = selectHtml({
    chosen: '',
    label: treeChangesTexts.about,
    name: 'edit-person',
    options: [['', treeChangesTexts.choosePerson], ...people],
  });
  return `${suggestionHtml(suggestion)}${select}<p class="hint">${treeChangesTexts.aboutHint}</p>`;
}

export function editFootHtml(suggestion: FamilySuggestion | null, hasForm: boolean): string {
  const isNew = suggestion != null && suggestion.status !== SuggestionStatus.APPROVED;
  const approveOnly = isNew
    ? `<button class="button" data-approve-only type="button">${treeChangesTexts.approveOnly}</button>`
    : '';
  const text = isNew ? treeChangesTexts.approveAdd : treeChangesTexts.add;
  const send = hasForm
    ? `<button class="button primary" data-element="edit-send" form="edit-form" type="submit">${text}</button>`
    : '';
  return approveOnly.length + send.length === 0
    ? ''
    : `<div class="sheet-foot"><p aria-live="polite" class="hint" data-element="edit-status"></p>${approveOnly}${send}</div>`;
}

export function editFormHtml(suggestion: FamilySuggestion | null, fields: string): string {
  const message =
    suggestion == null
      ? ''
      : `<label class="field-label">${treeChangesTexts.suggestionNote}<textarea class="ui-textarea" data-element="edit-message" maxlength="1000"></textarea></label>`;
  const hypothesis = suggestedHypothesis(suggestion);
  const closing =
    hypothesis == null
      ? ''
      : checkboxHtml(
          'edit-hypothesis',
          treeChangesTexts.hypothesisClose,
          '',
          suggestion?.action === SuggestionAction.APPROVE,
        );
  const places = Object.values(family().places)
    .map(({ name, state }) => (state == null ? name : shortPlaceText(`${name}, ${state}, Brasil`)))
    .toSorted((one, other) => one.localeCompare(other, 'pt-BR'));
  return `${suggestionHtml(suggestion)}<form class="edit-form" data-element="edit-form" data-form="edit" id="edit-form" novalidate>${fields}${closing}${message}${placesListHtml(places)}</form>`;
}

export function editTabsHtml(chosen: EditTab): string {
  const buttons = shownTabs.map(
    (tab) =>
      `<button aria-pressed="${String(tab === chosen)}" class="suggestion-tab" data-tab="${tab}" type="button">${tabTexts[tab]}</button>`,
  );
  return `<div aria-label="${treeChangesTexts.tabsLabel}" class="suggestion-tabs" role="group">${buttons.join('')}</div>`;
}

export function editTitleHtml(name: string | null, suggestion: FamilySuggestion | null): string {
  const title = `<h2 class="window-title" id="edit-title">${escapedHtml(name ?? treeChangesTexts.edit)}</h2>${adminBadgeHtml()}`;
  return suggestion == null
    ? title
    : `<button aria-label="${suggestionsTexts.back}" class="suggestions-back" data-back type="button">${iconHtml('back')}</button>${title}`;
}

function suggestionHtml(suggestion: FamilySuggestion | null): string {
  const files = suggestion?.files ?? [];
  const attachments =
    files.length === 0
      ? ''
      : `<p class="edit-suggestion-text hint">${treeChangesTexts.attachmentsStay}</p>`;
  return suggestion == null
    ? ''
    : `<div class="edit-suggestion"><b>${escapedHtml(suggestion.authorName)}</b>${askedHtml(suggestion)}<p class="edit-suggestion-text">${escapedHtml(suggestion.message)}</p>${attachments}</div>`;
}
