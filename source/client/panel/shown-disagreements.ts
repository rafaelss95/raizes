import type { Disagreement } from '#source/client/family/disagreements';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { clearestPair, disagreementsOf } from '#source/client/family/disagreements';
import { isLockedDocument } from '#source/client/family/document-access';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';

export function shownDisagreements(id: string): ReadonlyArray<ShownDisagreement> {
  const locked = new Set(
    shownDocuments().flatMap((document) => (isLockedDocument(document) ? [document.id] : [])),
  );
  return disagreementsOf(id).flatMap((disagreement) => {
    const readings = disagreement.readings.filter(({ documentId }) => !locked.has(documentId));
    return shownDisagreement({ ...disagreement, readings }) ?? [];
  });
}

function shownDisagreement(disagreement: Disagreement): ShownDisagreement | null {
  const pair = clearestPair(disagreement);
  const texts = new Set(disagreement.readings.map(({ text }) => text));
  return pair == null
    ? null
    : {
        kind: disagreement.kind,
        pair: pair.map(({ documentId }) => documentId).join(VALUE_SEPARATOR),
        readings: [...texts].join(' · '),
      };
}

export type ShownDisagreement = { kind: Disagreement['kind']; pair: string; readings: string };
