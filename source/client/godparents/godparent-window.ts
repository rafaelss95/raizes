import '#source/client/godparents/godparent-window.css';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { pressedButton } from '#source/client/controls/elements';
import { baptismsWithGodparent } from '#source/client/godparents/godparent-baptisms';
import { godparentKey } from '#source/client/godparents/godparent-key';
import { godparentHtml } from '#source/client/godparents/godparent-markup';
import { elementOf } from '#source/client/page/dom';
import { closeSheet, showSheet, startSheet } from '#source/client/windows/sheet';

const sheet = { element: 'godparent-modal', name: WindowName.GODPARENT };

export function startGodparent(): void {
  registerPageActions({
    openGodparent: (name, childId) => openKey(godparentKey({ baptismId: childId, name })),
  });
  startSheet(sheet, openKey);
  elementOf(sheet.element, HTMLElement).addEventListener('click', (event) => {
    const button = pressedButton(event);
    followLink(button?.dataset ?? {});
  });
}

function followLink({ document: documentId, person }: DOMStringMap): void {
  if (person != null) {
    closeSheet(sheet);
    pageAction('openPerson')(person);
    pageAction('selectPerson')(person);
  } else if (documentId != null) {
    pageAction('openDocument')(documentId);
  }
}

function openKey(key: string): void {
  const baptisms = baptismsWithGodparent(key);
  if (baptisms.length > 0) {
    elementOf('godparent-body', HTMLElement).innerHTML = godparentHtml(baptisms);
    showSheet(sheet, key);
  }
}
