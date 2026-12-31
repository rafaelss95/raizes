import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement } from '#source/client/controls/elements';
import { closeSheet, showSheet, startSheet } from '#source/client/dialogs/sheet';
import {
  discoveriesHtml,
  discoveryTabsHtml,
  shownTab,
} from '#source/client/discoveries/discoveries-markup';
import { elementOf } from '#source/client/page/dom';

const sheet = { element: 'discoveries-modal', name: WindowName.DISCOVERIES };

function closeDiscoveries(): void {
  closeSheet(sheet);
}

export function startDiscoveries(): void {
  registerPageActions({ openDiscoveries });
  startSheet(sheet, openDiscoveries);
  elementOf(sheet.element, HTMLElement).addEventListener('click', onClick);
}

function onClick(event: Event): void {
  const pressed = closestElement(
    event,
    '[data-document], [data-go-to-person], [data-discovery-tab]',
  );
  const { discoveryTab, document: documentId, goToPerson } = pressed?.dataset ?? {};
  if (goToPerson != null) {
    event.preventDefault();
    closeDiscoveries();
    pageAction('openPerson')(goToPerson);
  } else if (documentId != null) {
    pageAction('openDocument')(documentId);
  } else if (discoveryTab != null) {
    openDiscoveries(discoveryTab);
    tabsElement().querySelector<HTMLElement>(`[data-discovery-tab="${discoveryTab}"]`)?.focus();
  }
}

function openDiscoveries(wanted = ''): void {
  const chosen = shownTab(wanted);
  const chosenName: string = chosen;
  showSheet(sheet, chosenName === wanted ? wanted : '');
  tabsElement().innerHTML = discoveryTabsHtml(chosen);
  elementOf('discoveries-body', HTMLElement).innerHTML = discoveriesHtml(chosen);
}

function tabsElement(): HTMLElement {
  return elementOf('discoveries-tabs', HTMLElement);
}
