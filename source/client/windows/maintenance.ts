import { WindowName, closedWindow, registerWindow } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { pressedButton } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { closeSheet, isSheetOpen, showSheet } from '#source/client/windows/sheet';
import { startDismissal } from '#source/client/windows/window-dismissal';

const ELEMENT = 'maintenance-modal';
const tabs = [WindowName.BACKUPS, WindowName.FAILURES] as const;
const screen: MaintenanceScreen = { tab: WindowName.BACKUPS };

export function closeMaintenance(): void {
  closeSheet({ element: ELEMENT, name: screen.tab });
}

export function isMaintenanceOpen(tab: MaintenanceTab): boolean {
  const { tab: shown } = screen;
  return shown === tab && isSheetOpen({ element: ELEMENT, name: tab });
}

export function showMaintenance(tab: MaintenanceTab): void {
  screen.tab = tab;
  for (const name of tabs) {
    elementOf(`${name}-body`, HTMLElement).hidden = name !== tab;
    if (name !== tab) {
      closedWindow(name);
    }
  }
  for (const button of tabsElement().querySelectorAll<HTMLElement>('[data-maintenance]')) {
    button.setAttribute('aria-pressed', String(button.dataset.maintenance === tab));
  }
  showSheet({ element: ELEMENT, name: tab });
}

export function startMaintenance(tab: MaintenanceTab, open: () => void): void {
  registerWindow(tab, {
    close: () => {
      if (isMaintenanceOpen(tab)) {
        closeMaintenance();
      }
    },
    open,
  });
  startDismissal(elementOf(ELEMENT, HTMLElement), closeMaintenance);
  tabsElement().addEventListener('click', (event) => {
    const button = pressedButton(event);
    const pressed = tabs.find((name) => name === button?.dataset.maintenance);
    if (pressed != null && pressed !== tab && tab === screen.tab) {
      openOther(pressed);
    }
  });
}

function openOther(tab: MaintenanceTab): void {
  switch (tab) {
    case WindowName.BACKUPS:
      pageAction('openBackups')();
      break;
    case WindowName.FAILURES:
      pageAction('openFailures')();
      break;
  }
}

function tabsElement(): HTMLElement {
  return elementOf('maintenance-tabs', HTMLElement);
}

type MaintenanceScreen = { tab: MaintenanceTab };

export type MaintenanceTab = (typeof tabs)[number];
