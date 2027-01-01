import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import { adminLockHtml } from '#source/client/access/admin-badge';
import { showEditRight } from '#source/client/access/edit-right';
import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { hideHelpTooltip, listenToHelpButtons } from '#source/client/controls/help-tooltips';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { findPerson } from '#source/client/family/family-store';
import { kinshipWithName } from '#source/client/family/kinship';
import { firstName, hasOnlyFirstName } from '#source/client/family/names';
import { childIds, parentIds, partnerIds } from '#source/client/family/relatives';
import { cousinExplanation } from '#source/client/kinship-dialog/kinship-sentence';
import { elementOf, escapedHtml, isPhone } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { personDetailsHtml } from '#source/client/panel/person-details';
import { addressesInSources } from '#source/client/panel/source-links';
import { panelPhotoHtml } from '#source/client/photos/photo-markup';
import {
  linksWithoutDocument,
  personDocumentsHtml,
} from '#source/client/scenes/documents/document-cards';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import { cardCopy } from '#source/client/texts/card-texts';
import { sourceLinkText } from '#source/client/texts/documents-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { inlineFlowerHtml } from '#source/client/tree/flower';
import { centerAbovePanel, restoreViewAfterPanel } from '#source/client/tree/viewport';

const BIRTH_YEAR_PATTERN = /\d{2}\/\d{2}\/(?<year>\d{4})/u;
const CENTER_DELAY_IN_MILLISECONDS = 30;
const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const CLOSE_MILLISECONDS = 280;
const DECEASED_ICON =
  '<svg class="deceased-icon" viewBox="0 0 12 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 1.5v15M1.5 6.2h9"/></svg>';
const EDIT_ICON =
  '<svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" viewBox="0 0 24 24" width="18"><path d="M4 20l1.100-4.300L16.300 4.500a2.200 2.200 0 0 1 3.200 3.200L8.300 18.900z" /></svg>';
const HIDDEN = 'hidden';
const birthdayFlower = { moment: 100, size: 17 };

export function closePanel(): void {
  const panel = panelElement();
  hideHelpTooltip();
  restoreViewAfterPanel();
  panel.hidden = true;
  setTimeout(() => {
    clearClosedPanel();
  }, CLOSE_MILLISECONDS);
}

export function panelHtml(person: Person): string {
  return `${headHtml(person)}<div class="panel-body">${personDocumentsHtml(person.id)}${personDetailsHtml(person)}${linksHtml(person)}${reportButtonsHtml(person.id)}${dossierButtonHtml()}</div>${actionsHtml(person)}`;
}

export function renderPanel(): void {
  const person = findPerson(viewState.selectedId);
  if (person == null) {
    closePanel();
  } else {
    const panel = panelElement();
    hideHelpTooltip();
    panel.innerHTML = panelHtml(person);
    listenToHelpButtons(panel);
    panel.setAttribute('aria-label', panelCopy.sheetOf(person.name));
    panel.hidden = false;
    showEditRight(person.id);
    pageAction('showDisagreements')(person.id);
    pageAction('markGlossary')([...panel.querySelectorAll<HTMLElement>('.detail-value')]);
  }
  updateAddress();
}

export function selectPerson(id: string): void {
  viewState.selectedId = id;
  renderPanel();
  pageAction('updateHighlight')();
  if (isPhone()) {
    setTimeout(() => {
      centerAbovePanel(id);
    }, CENTER_DELAY_IN_MILLISECONDS);
  }
}

export function startPersonPanel(): void {
  panelElement().addEventListener('click', ({ target }) => {
    if (target instanceof Element) {
      answerClick(target);
    }
  });
}

function actionsHtml(person: Person): string {
  const viewButton =
    person.id === viewState.rootId
      ? ''
      : `<button class="button primary" type="button" data-element="view-from-here">${escapedHtml(panelCopy.viewAs(firstName(person.id)))}</button>`;
  return `<div class="panel-actions"><button class="button" type="button" data-element="suggest-from-panel" data-family-only aria-label="${panelCopy.suggest}">${panelCopy.shortSuggest}</button><button class="button" type="button" data-element="copy-link">${panelCopy.copyLink}</button>${viewButton}</div>`;
}

function answerButton(name: string, selectedId: string): void {
  switch (name) {
    case 'copy-link':
      pageAction('copyPersonLink')(selectedId);
      break;
    case 'edit-from-panel':
      pageAction('openEdit')(selectedId);
      break;
    case 'open-descendants':
      openReportOf(ReportKind.DESCENDANTS, selectedId);
      break;
    case 'open-dossier':
      pageAction('openDossier')(selectedId);
      break;
    case 'open-family-sheet':
      openReportOf(ReportKind.FAMILY_SHEET, selectedId);
      break;
    case 'open-photo':
      pageAction('openPhoto')(selectedId);
      break;
    case 'suggest-from-panel':
      pageAction('openSuggestion')(selectedId);
      break;
    case 'unlink-from-panel':
      pageAction('openUnlink')(selectedId);
      break;
    case 'view-from-here':
      pageAction('viewAs')(selectedId);
      break;
  }
}

function answerClick(target: Element): void {
  if (openPaper(target)) {
    return;
  }
  const strength = target.closest<HTMLElement>('[data-evidence]')?.dataset.evidence;
  if (strength != null) {
    pageAction('openEvidence')(strength);
    return;
  }
  const relativeId = target.closest<HTMLElement>('[data-go-to]')?.dataset.goTo;
  if (target.closest('[data-element="close-panel"]') != null) {
    viewState.selectedId = null;
    renderPanel();
    pageAction('updateHighlight')();
  } else if (relativeId != null) {
    pageAction('openPerson')(relativeId);
  } else if (viewState.selectedId != null) {
    const name = target.closest<HTMLElement>('[data-element]')?.dataset.element ?? '';
    answerButton(name, viewState.selectedId);
  }
}

function birthdayText({ shortBirth }: Person): string {
  const year = BIRTH_YEAR_PATTERN.exec(shortBirth)?.groups?.year;
  return year == null
    ? panelCopy.birthdayToday
    : panelCopy.ageToday(new Date().getFullYear() - numberFrom(year));
}

function clearClosedPanel(): void {
  const panel = panelElement();
  if (panel.hasAttribute(HIDDEN)) {
    panel.innerHTML = '';
  }
}

function dossierButtonHtml(): string {
  return `<div class="dossier-opener" data-family-only><button class="button" data-element="open-dossier" type="button">${panelCopy.dossier}</button></div>`;
}

function headHtml(person: Person): string {
  const { id, isDeceased, name } = person;
  const mark = isDeceased === true ? DECEASED_ICON : '';
  const isBirthday = isBirthdayToday(id);
  const flower = isBirthday ? inlineFlowerHtml(birthdayFlower) : '';
  const birthday = isBirthday ? birthdayText(person) : '';
  const missingSurname = hasOnlyFirstName(person)
    ? `<div class="panel-role" data-part="missing-surname">${cardCopy.missingSurname}</div>`
    : '';
  const role = kinshipWithName(viewState.rootId, id);
  const explanation = cousinExplanation(id, viewState.rootId);
  const bridge =
    explanation == null ? '' : `<div class="panel-role">${escapedHtml(explanation)}.</div>`;
  return `<div class="panel-head">${panelPhotoHtml(person)}<div class="panel-title"><div class="panel-name">${mark}<span>${escapedHtml(name)}</span></div>${missingSurname}<div class="panel-role">${flower}${escapedHtml(role)}${birthday}</div>${bridge}</div><button class="button edit-panel" type="button" data-element="edit-from-panel" data-editor-only aria-label="${panelCopy.edit}" data-label="${panelCopy.edit}">${EDIT_ICON}<span data-admin-mark="lock" data-icon>${adminLockHtml()}</span></button><button class="button close-panel" type="button" data-element="close-panel" aria-label="${panelCopy.close}" data-label="${panelCopy.close}">${CLOSE_ICON}</button></div>`;
}

function linksHtml(person: Person): string {
  const { sources = [] } = person;
  const shown = addressesInSources(sources);
  const links = linksWithoutDocument(person).flatMap(({ address, title }) =>
    shown.has(address)
      ? []
      : `<a href="${escapedHtml(address)}" target="_blank" rel="noopener">${escapedHtml(title)}<span class="site">${sourceLinkText(address)}</span></a>`,
  );
  const heading = sources.length === 0 ? detailLineHtml(panelCopy.source, '') : '';
  return links.length === 0 ? '' : `${heading}<div class="links">${links.join('')}</div>`;
}

function openPaper(target: Element): boolean {
  const pair = target.closest<HTMLElement>('[data-compare]')?.dataset.compare;
  const documentId = target.closest<HTMLElement>('[data-document]')?.dataset.document;
  if (pair != null) {
    pageAction('openCompare')(pair);
  } else if (documentId != null) {
    pageAction('openDocument')(documentId, { personId: viewState.selectedId ?? '' });
  }
  return (pair ?? documentId) != null;
}

function openReportOf(kind: ReportKind, personId: string): void {
  pageAction('openReport')([kind, personId].join(VALUE_SEPARATOR));
}

function panelElement(): HTMLElement {
  return elementOf('person-panel', HTMLElement);
}

function reportButtonsHtml(id: string): string {
  const buttons = [
    childIds(id).length + parentIds(id).length + partnerIds(id).length === 0
      ? []
      : reportButtonHtml('open-family-sheet', panelCopy.familySheet),
    childIds(id).length === 0 ? [] : reportButtonHtml('open-descendants', panelCopy.descendants),
  ].flat();
  return buttons.length === 0
    ? ''
    : `<div class="dossier-opener report-openers">${buttons.join('')}</div>`;
}

function reportButtonHtml(name: string, text: string): string {
  return `<button class="button" data-element="${name}" type="button">${text}</button>`;
}
