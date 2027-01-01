import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { showSheet, startSheet } from '#source/client/dialogs/sheet';
import { evidenceHtml } from '#source/client/evidence/evidence-markup';
import { elementOf } from '#source/client/page/dom';

const sheet = { element: 'evidence-modal', name: WindowName.EVIDENCE };

export function startEvidence(): void {
  registerPageActions({ openEvidence });
  startSheet(sheet, openEvidence);
}

function openEvidence(strength = ''): void {
  elementOf('evidence-body', HTMLElement).innerHTML = evidenceHtml(strength);
  showSheet(sheet, strength);
}
