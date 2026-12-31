import type { ListedFailure } from '#source/client/site-failures/failures-client';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { escapedHtml } from '#source/client/page/dom';
import {
  failureLines,
  failuresTexts,
  failureSummary,
  removeLabel,
  screenText,
} from '#source/client/texts/failures-texts';
import { shortMomentText } from '#source/client/texts/moment-texts';

export function failuresHtml(failures: ReadonlyArray<ListedFailure>, now: Date): string {
  if (failures.length === 0) {
    return emptyListHtml({
      drawing: EmptyDrawing.CHECK,
      hint: failuresTexts.emptyHint,
      title: failuresTexts.empty,
    });
  }
  const rows = failures.map((failure) => rowHtml(failure, now));
  return `<p class="failures-note">${failuresTexts.note}</p><ul class="failure-rows">${rows.join('')}</ul>`;
}

function rowHtml(failure: ListedFailure, now: Date): string {
  const id = escapedHtml(failure.id);
  const lines = failureLines(failure).map((line) => `<li>${escapedHtml(line)}</li>`);
  const summary = failureSummary(failure, shortMomentText(failure.lastAt, now) ?? '');
  return `<li class="failure"><b>${escapedHtml(screenText(failure.screen))}</b><small class="failure-summary">${escapedHtml(summary)}</small><details class="failure-details" data-details="${id}"><summary class="failure-toggle">${failuresTexts.details}</summary><ul class="failure-lines">${lines.join('')}</ul></details><div class="failure-foot"><button class="button" data-copy="${id}" type="button">${failuresTexts.copy}</button><button aria-label="${escapedHtml(removeLabel(failure))}" class="button" data-remove="${id}" type="button">${failuresTexts.remove}</button></div></li>`;
}
