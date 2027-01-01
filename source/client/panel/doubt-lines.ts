import type { Disagreement } from '#source/client/family/disagreements';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { clearestPair, disagreementsOf } from '#source/client/family/disagreements';
import { isLockedDocument } from '#source/client/family/document-access';
import { personOf } from '#source/client/family/family-store';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { rowsHtml } from '#source/client/panel/chips';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { isClosedToGuest } from '#source/client/panel/person-details';
import { toConfirmLines } from '#source/client/panel/to-confirm';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { disagreementTexts } from '#source/client/texts/disagreements-texts';

export function startDoubtLines(): void {
  registerPageActions({ showDoubts });
}

function disagreementsHtml(id: string): string {
  const locked = new Set(
    shownDocuments().flatMap((document) => (isLockedDocument(document) ? [document.id] : [])),
  );
  const chips = disagreementsOf(id).flatMap((disagreement) => {
    const readings = disagreement.readings.filter(({ documentId }) => !locked.has(documentId));
    return chipHtml({ ...disagreement, readings });
  });
  return chips.length === 0 ? '' : detailLineHtml(disagreementTexts.heading, rowsHtml(chips));
}

function chipHtml(disagreement: Disagreement): ReadonlyArray<string> {
  const pair = clearestPair(disagreement);
  if (pair == null) {
    return [];
  }
  const { title } = disagreementTexts.kinds[disagreement.kind];
  const texts = new Set(disagreement.readings.map(({ text }) => text));
  const value = pair.map(({ documentId }) => documentId).join(VALUE_SEPARATOR);
  const readings = escapedHtml([...texts].join(' · '));
  return [
    `<button aria-label="${escapedHtml(disagreementTexts.open(title))}" class="chip weak-link" data-compare="${value}" type="button"><span>${title}</span><small>${readings}</small></button>`,
  ];
}

function showDoubts(id: string): void {
  if (viewState.selectedId === id) {
    const place = elementOf('doubts', HTMLElement);
    place.innerHTML = [toConfirmHtml(id), disagreementsHtml(id)].join('');
    place.hidden = place.innerHTML.length === 0;
  }
}

function toConfirmHtml(id: string): string {
  const person = personOf(id);
  return isClosedToGuest(person) ? '' : toConfirmLines(person).join('');
}
