import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Person } from '#source/client/family/family-types';
import { adminLockHtml } from '#source/client/access/admin-badge';
import { showEditRight } from '#source/client/access/edit-right';
import { updateAddress } from '#source/client/app/address';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { hideHelpNote } from '#source/client/controls/help-note';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { findPerson } from '#source/client/family/family-store';
import { kinshipWithName } from '#source/client/family/kinship';
import { firstName, hasOnlyFirstName } from '#source/client/family/names';
import { cousinExplanation } from '#source/client/kinship-window/kinship-sentence';
import { elementOf, escapedHtml, isPhone } from '#source/client/page/dom';
import { paperGroupHtml } from '#source/client/panel/paper-group';
import { personDetailsHtml } from '#source/client/panel/person-details';
import { shownPortrait } from '#source/client/photos/person-photos';
import { listenToPhotoFile } from '#source/client/photos/photo-file';
import { panelPhotoHtml } from '#source/client/photos/photo-markup';
import { portraitLine } from '#source/client/photos/portrait-line';
import { cardCopy } from '#source/client/texts/card-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { inlineFlowerHtml } from '#source/client/tree/flower';
import { meetPerson } from '#source/client/tree/newcomers';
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
const MENU_GAP_IN_PIXELS = 6;
const birthdayFlower = { moment: 100, size: 17 };

export function closePanel(): void {
  const panel = panelElement();
  hideHelpNote();
  restoreViewAfterPanel();
  panel.hidden = true;
  setTimeout(() => clearClosedPanel(), CLOSE_MILLISECONDS);
}

export function panelHtml(person: Person): string {
  return `${headHtml(person)}<div class="panel-body">${personDetailsHtml(person)}${paperGroupHtml(person) ?? ''}</div>${actionsHtml(person)}`;
}

export function renderPanel(): void {
  const person = findPerson(viewState.selectedId);
  if (person == null) {
    closePanel();
  } else {
    const panel = panelElement();
    hideHelpNote();
    panel.innerHTML = panelHtml(person);
    panel.setAttribute('aria-label', panelCopy.sheetOf(person.name));
    panel.hidden = false;
    meetPerson(person.id);
    showEditRight(person.id);
    pageAction('showDoubts')(person.id);
    pageAction('showLevelMoves')(person.id);
    pageAction('markGlossary')([
      ...panel.querySelectorAll<HTMLElement>('.detail-value, .paper-source'),
    ]);
  }
  updateAddress();
}

export function selectPerson(id: string): void {
  viewState.selectedId = id;
  renderPanel();
  pageAction('updateHighlight')();
  if (isPhone()) {
    setTimeout(() => centerAbovePanel(id), CENTER_DELAY_IN_MILLISECONDS);
  }
}

export function startPersonPanel(): void {
  listenToPhotoFile(panelElement(), (file) => {
    if (viewState.selectedId != null) {
      pageAction('changePhoto')(viewState.selectedId, file);
    }
  });
  panelElement().addEventListener('click', ({ target }) => {
    if (target instanceof Element) {
      answerClick(target);
    }
  });
  panelElement().addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && viewState.selectedId != null) {
      event.stopPropagation();
      const id = CSS.escape(viewState.selectedId);
      const card = document.querySelector<HTMLElement>(`.card[data-id="${id}"]`);
      leavePanel();
      card?.focus({ preventScroll: true });
    }
  });
}

function actionsHtml(person: Person): string {
  const viewButton =
    person.id === viewState.rootId
      ? ''
      : `<button class="button primary" type="button" data-element="view-from-here">${escapedHtml(panelCopy.viewAs(firstName(person.id)))}</button>`;
  return `<div class="button-row panel-actions"><button class="button" type="button" data-element="suggest-from-panel" data-family-only aria-label="${panelCopy.suggest}">${panelCopy.shortSuggest}</button><button class="button" type="button" data-element="more-from-panel" aria-haspopup="menu">${panelCopy.more}</button>${viewButton}</div>`;
}

function answerButton(name: string, selectedId: string): void {
  switch (name) {
    case 'edit-from-panel':
      pageAction('openEdit')(selectedId);
      break;
    case 'more-from-panel':
      openMore(selectedId);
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
  if (openPaper(target) || openGodparent(target)) {
    return;
  }
  const relativeId = target.closest<HTMLElement>('[data-go-to]')?.dataset.goTo;
  if (target.closest('[data-element="close-panel"]') != null) {
    leavePanel();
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
  return `<div class="panel-head">${panelPhotoHtml(person)}<div class="panel-title"><div class="panel-name">${mark}<span>${escapedHtml(name)}</span></div>${missingSurname}<div class="panel-role">${flower}${escapedHtml(role)}${birthday}</div>${bridge}${portraitHtml(id) ?? ''}</div><button class="button edit-panel" type="button" data-element="edit-from-panel" data-editor-only aria-label="${panelCopy.edit}" data-label="${panelCopy.edit}">${EDIT_ICON}<span data-admin-mark="lock" data-icon>${adminLockHtml()}</span></button><button class="button close-panel" type="button" data-element="close-panel" aria-label="${panelCopy.close}" data-label="${panelCopy.close}">${CLOSE_ICON}</button></div>`;
}

function leavePanel(): void {
  viewState.selectedId = null;
  renderPanel();
  pageAction('updateHighlight')();
}

function openGodparent(target: Element): boolean {
  const name = target.closest<HTMLElement>('[data-godparent]')?.dataset.godparent;
  if (name != null) {
    pageAction('openGodparent')(name, viewState.selectedId ?? '');
  }
  return name != null;
}

function openMore(id: string): void {
  const { left: x, top: y } = elementOf('more-from-panel', HTMLElement).getBoundingClientRect();
  pageAction('openPersonMenu')(id, { x, y: y - MENU_GAP_IN_PIXELS });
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

function panelElement(): HTMLElement {
  return elementOf('person-panel', HTMLElement);
}

function portraitHtml(id: string): string | null {
  const portrait = shownPortrait(id);
  const line = portrait == null ? null : portraitLine(portrait);
  return line == null
    ? null
    : `<div class="panel-role" data-part="portrait-credit">${escapedHtml(line)}</div>`;
}
