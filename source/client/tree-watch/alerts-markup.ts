import type { AlertSide, ShownAlert } from '#source/client/tree-watch/alert-types';
import { SubjectKind } from '#source/client/family/family-types';
import { escapedHtml } from '#source/client/page/dom';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { treeWatchTexts } from '#source/client/texts/tree-watch-texts';
import { shownSide } from '#source/client/tree-watch/alert-side';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';

const ARROW_ICON =
  '<svg aria-hidden="true" class="alert-arrow" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="16"><path d="M9 5l7 7-7 7"/></svg>';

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

function sideHtml(side: AlertSide): string {
  const { description, label, place, value } = shownSide(side);
  return `<button aria-label="${escapedHtml(description)}" class="alert-side" ${targetHtml(side)} type="button"><small class="alert-label">${escapedHtml(label)}</small><b>${escapedHtml(value)}</b><span class="alert-place"><span>${escapedHtml(place)}</span>${ARROW_ICON}</span></button>`;
}

function targetHtml({ subject: { id, kind } }: AlertSide): string {
  switch (kind) {
    case SubjectKind.DOCUMENT:
      return `data-open-document="${escapedHtml(id)}"`;
    case SubjectKind.HYPOTHESIS:
    case SubjectKind.LEVELS:
    case SubjectKind.PERSON:
      return `data-open-person="${escapedHtml(id)}"`;
  }
}
