import type { AlertSide, ShownAlert } from '#source/client/tree-watch/alert-types';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { family, findPerson } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import { escapedHtml } from '#source/client/page/dom';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { openSideText, sideLabel, treeWatchTexts } from '#source/client/texts/tree-watch-texts';
import { SideKind } from '#source/client/tree-watch/alert-types';

const ARROW_ICON =
  '<svg aria-hidden="true" class="alert-arrow" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="16"><path d="M9 5l7 7-7 7"/></svg>';
const emptyTexts: Readonly<Partial<Record<SideKind, string>>> = {
  [SideKind.PERSON]: treeWatchTexts.withoutDates,
  [SideKind.STILL_ALIVE]: treeWatchTexts.withoutDeath,
};

export function alertsHtml(alerts: ReadonlyArray<ShownAlert>, now: Date): string {
  const open = alerts.filter(({ isSettled }) => !isSettled);
  const settled = alerts.filter(({ isSettled }) => isSettled);
  const list =
    open.length === 0
      ? emptyListHtml({
          drawing: EmptyDrawing.CHECK,
          hint: treeWatchTexts.emptyHint,
          title: treeWatchTexts.empty,
        })
      : `<p class="alerts-hint">${treeWatchTexts.hint}</p>${listHtml(open, now)}`;
  const checked =
    settled.length === 0
      ? ''
      : `<details class="alerts-settled"><summary class="settled-title">${treeWatchTexts.settledTitle(settled.length)}</summary>${listHtml(settled, now)}</details>`;
  return `${list}${checked}`;
}

function alertHtml(alert: ShownAlert, now: Date): string {
  const { foundAt, id, isSettled, sides, title } = alert;
  const label = isSettled ? treeWatchTexts.reopen : treeWatchTexts.settle;
  const moment = shortMomentText(foundAt, now) ?? '';
  return `<li class="alert-card"><h3 class="alert-title">${escapedHtml(title)}</h3><div class="alert-sides">${sides.map((side) => sideHtml(side)).join('')}</div><div class="alert-foot"><time datetime="${escapedHtml(foundAt)}">${moment}</time><button aria-label="${escapedHtml(`${label}: ${title}`)}" class="button settle-button" data-is-settled="${String(!isSettled)}" data-settle="${escapedHtml(id)}" type="button">${label}</button></div></li>`;
}

function listHtml(alerts: ReadonlyArray<ShownAlert>, now: Date): string {
  return `<ul class="alert-cards">${alerts.map((alert) => alertHtml(alert, now)).join('')}</ul>`;
}

function sideHtml({ kind, subject, text }: AlertSide): string {
  const { id } = subject;
  const isDocument = subject.kind === SubjectKind.DOCUMENT;
  const document = family().documents.find((each) => each.id === id);
  const place = (isDocument ? document?.title : findPerson(id)?.name) ?? '';
  const target = `${isDocument ? 'data-open-document' : 'data-open-person'}="${escapedHtml(id)}"`;
  const label = escapedHtml(sideLabel(kind, isDocument));
  const value = text.length === 0 ? (emptyTexts[kind] ?? '') : text;
  return `<button aria-label="${label}: ${escapedHtml(`${value}. ${openSideText(place)}`)}" class="alert-side" ${target} type="button"><small class="alert-label">${label}</small><b>${escapedHtml(value)}</b><span class="alert-place"><span>${escapedHtml(place)}</span>${ARROW_ICON}</span></button>`;
}
