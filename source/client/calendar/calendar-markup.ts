import type { CalendarPage } from '#source/client/calendar/calendar-pages';
import { CalendarDevice } from '#source/client/calendar/calendar-device';
import { calendarPages, subscriptionAddress } from '#source/client/calendar/calendar-pages';
import { escapedHtml } from '#source/client/page/dom';
import {
  calendarDeviceTexts,
  calendarSteps,
  calendarTexts,
} from '#source/client/texts/calendar-texts';
import { waitingHtml } from '#source/client/windows/loading';

const deviceOrder = [CalendarDevice.IPHONE, CalendarDevice.ANDROID, CalendarDevice.COMPUTER];

export function calendarHtml(device: CalendarDevice, address: string): string {
  const steps = calendarSteps[device]
    .map((step) => `<li class="calendar-step">${escapedHtml(step)}</li>`)
    .join('');
  const notes = calendarTexts.notes.map((note) => `<li>${note}</li>`).join('');
  return `<ol class="calendar-steps">${steps}</ol><div class="button-row calendar-actions">${actionsHtml(device, address)}</div><ul class="calendar-notes">${notes}</ul>`;
}

export function calendarTabsHtml(device: CalendarDevice): string {
  return deviceOrder
    .map(
      (each) =>
        `<button class="suggestion-tab" type="button" data-calendar-device="${each}" aria-pressed="${String(each === device)}">${calendarDeviceTexts[each]}</button>`,
    )
    .join('');
}

export function failureHtml(text: string): string {
  return `<div class="sheet-message"><p>${escapedHtml(text)}</p><button class="button" type="button" data-calendar-retry>${calendarTexts.retry}</button></div>`;
}

export function loadingHtml(): string {
  return waitingHtml(calendarTexts.loading);
}

function actionsHtml(device: CalendarDevice, address: string): string {
  switch (device) {
    case CalendarDevice.ANDROID:
      return `<button class="button primary" type="button" data-calendar-send>${calendarTexts.computerLink}</button>`;
    case CalendarDevice.COMPUTER:
      return [
        ...calendarPages(address).map((page) => linkHtml(page)),
        `<button class="button" type="button" data-calendar-copy>${calendarTexts.copy}</button>`,
      ].join('');
    case CalendarDevice.IPHONE:
      return `<a class="button primary" href="${escapedHtml(subscriptionAddress(address))}">${calendarTexts.apple}</a>`;
  }
}

function linkHtml({ address, isNewTab, text }: CalendarPage): string {
  const target = isNewTab ? ' rel="noopener noreferrer" target="_blank"' : '';
  return `<a class="button" href="${escapedHtml(address)}"${target}>${text}</a>`;
}
