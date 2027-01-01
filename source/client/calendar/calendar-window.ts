import type { CalendarLink } from '#source/client/calendar/calendar-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { loadCalendarLink, saveMemories } from '#source/client/calendar/calendar-client';
import { calendarDevice, CalendarDevice } from '#source/client/calendar/calendar-device';
import {
  calendarHtml,
  calendarTabsHtml,
  failureHtml,
  loadingHtml,
} from '#source/client/calendar/calendar-markup';
import { ignoreFailure } from '#source/client/controls/elements';
import { isGuest } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { calendarTexts } from '#source/client/texts/calendar-texts';
import { listenToSheet, showSheet, startSheet } from '#source/client/windows/sheet';

const GIVEN_UP = 'AbortError';
const sheet = { element: 'calendar-modal', name: WindowName.CALENDAR };
const screen: CalendarScreen = { device: CalendarDevice.COMPUTER, failure: null, link: null };

export function startCalendar(): void {
  registerPageActions({ openCalendar });
  startSheet(sheet, openCalendar);
  listenToSheet(sheet, pressButton, () => Promise.resolve());
  memoriesChoice().addEventListener('change', () => {
    chooseMemories().catch(ignoreFailure);
  });
}

function addressOf({ path }: CalendarLink): string {
  return new URL(path, location.origin).href;
}

async function chooseMemories(): Promise<void> {
  const choice = memoriesChoice();
  const hasMemories = choice.checked;
  choice.disabled = true;
  const { failure, link } = await saveMemories(hasMemories);
  screen.link = link ?? screen.link;
  choice.disabled = false;
  choice.checked = link?.hasMemories ?? !hasMemories;
  pageAction('showToast')(
    failure ?? (hasMemories ? calendarTexts.memoriesOn : calendarTexts.memoriesOff),
  );
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    pageAction('showToast')(calendarTexts.copied);
  } catch {
    pageAction('showToast')(calendarTexts.copyFailed);
  }
}

function draw(): void {
  const { device, failure, link } = screen;
  elementOf('calendar-tabs', HTMLElement).innerHTML = calendarTabsHtml(device);
  const waiting = failure == null ? loadingHtml() : failureHtml(failure);
  elementOf('calendar-body', HTMLElement).innerHTML =
    link == null ? waiting : calendarHtml(device, addressOf(link));
}

async function loadLink(): Promise<void> {
  Object.assign(screen, { failure: null, link: null });
  memoriesChoice().disabled = true;
  draw();
  const { failure, link } = await loadCalendarLink();
  Object.assign(screen, { failure, link });
  memoriesChoice().disabled = link == null;
  memoriesChoice().checked = link?.hasMemories === true;
  draw();
}

function memoriesChoice(): HTMLInputElement {
  return elementOf('calendar-memories', HTMLInputElement);
}

function openCalendar(): void {
  if (isGuest()) {
    return;
  }
  screen.device = calendarDevice(navigator);
  showSheet(sheet);
  loadLink().catch(ignoreFailure);
}

function pressButton({ dataset }: HTMLButtonElement): void {
  const { calendarCopy, calendarDevice: chosen, calendarRetry, calendarSend } = dataset;
  const device = Object.values(CalendarDevice).find((each) => each === chosen);
  if (device != null) {
    screen.device = device;
    draw();
    document.querySelector<HTMLElement>(`[data-calendar-device="${device}"]`)?.focus();
  } else if (calendarRetry != null) {
    loadLink().catch(ignoreFailure);
  } else if (calendarSend != null) {
    sendToComputer().catch(ignoreFailure);
  } else if (calendarCopy != null && screen.link != null) {
    copyText(addressOf(screen.link)).catch(ignoreFailure);
  }
}

async function sendToComputer(): Promise<void> {
  const url = `${location.origin}/?${WindowName.CALENDAR}`;
  if (!('share' in navigator)) {
    await copyText(url);
    return;
  }
  try {
    await navigator.share({ title: calendarTexts.title, url });
  } catch (error) {
    const isGivenUp = error instanceof DOMException && error.name === GIVEN_UP;
    if (!isGivenUp) {
      await copyText(url);
    }
  }
}

type CalendarScreen = { device: CalendarDevice; failure: string | null; link: CalendarLink | null };
