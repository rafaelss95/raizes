import type { RequestItem, RequestPlan } from '#source/client/questions/request-plan';
import { adminBadgeHtml, adminLockHtml } from '#source/client/access/admin-badge';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { escapedHtml } from '#source/client/page/dom';
import { isReadSince } from '#source/client/questions/request-plan';
import {
  laterText,
  reasonText,
  requestTexts,
  waitingSinceText,
} from '#source/client/texts/request-texts';

export function openRequestHtml(): string {
  return `<div class="sheet-foot"><button class="button request-open" data-request type="button">${requestTexts.open}${adminLockHtml(true)}</button></div>`;
}

export function requestFootHtml(file: RequestFile | null): string {
  const action =
    file == null
      ? `<button class="button primary" disabled type="button">${requestTexts.building}</button>`
      : `<a class="button primary" data-element="request-save" download="${escapedHtml(file.name)}" href="${escapedHtml(file.address)}">${requestTexts.download}</a>`;
  return `<div class="sheet-foot">${action}</div>`;
}

export function requestHtml({ laterCount, next, waiting }: RequestPlan): string {
  const later = laterCount === 0 ? '' : `<p class="hint request-note">${laterText(laterCount)}</p>`;
  const nextHtml =
    next.length === 0
      ? emptyListHtml({
          drawing: EmptyDrawing.CHECK,
          hint: requestTexts.emptyHint,
          title: requestTexts.empty,
        })
      : `<p class="hint request-note">${requestTexts.hint}</p><section class="question-section"><h3 class="question-section-title">${requestTexts.next} <small class="question-count">${String(next.length)}</small></h3><ol class="suggestion-rows">${next.map((item, index) => nextRowHtml(item, index)).join('')}</ol>${later}</section>`;
  return `<h3 class="question-title">${requestTexts.title}</h3><div class="question-mark">${adminBadgeHtml(true)}</div>${nextHtml}${waitingHtml(waiting)}`;
}

function nextRowHtml({ clues, question, reason }: RequestItem, index: number): string {
  return `<li class="suggestion-item"><button class="suggestion-row" data-question-id="${escapedHtml(question.id)}" type="button"><span aria-hidden="true" class="question-letters request-order">${String(index + 1)}</span><span><b class="suggestion-title">${escapedHtml(question.title)}</b><small class="suggestion-detail">${reasonText(reason, clues.length > 0)}</small></span></button></li>`;
}

function waitingHtml(waiting: ReadonlyArray<RequestItem>): string {
  const rows = waiting.map(
    (item) =>
      `<li class="suggestion-item request-waiting"><span><b class="request-heading">${escapedHtml(item.question.title)}</b><small class="request-since">${waitingSinceText(item.waitingSince ?? '', isReadSince(item))}</small></span><button class="button" data-ask-again="${escapedHtml(item.question.id)}" type="button">${requestTexts.askAgain}</button></li>`,
  );
  return rows.length === 0
    ? ''
    : `<section class="question-section"><h3 class="question-section-title">${requestTexts.waiting} <small class="question-count">${String(rows.length)}</small></h3><ul class="suggestion-rows">${rows.join('')}</ul></section>`;
}

export type RequestFile = { address: string; name: string };
