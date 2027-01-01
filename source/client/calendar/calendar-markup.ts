import { CalendarDevice } from '#source/client/calendar/calendar-device';
import { escapedHtml } from '#source/client/page/dom';
import {
  calendarDeviceTexts,
  calendarSteps,
  calendarTexts,
} from '#source/client/texts/calendar-texts';
import { waitingHtml } from '#source/client/windows/loading';
import { copy } from '#source/copy';

const GOOGLE_ADDRESS = 'https://calendar.google.com/calendar/render';
const OUTLOOK_ADDRESS = 'https://outlook.live.com/calendar/0/addfromweb';
const PROTOCOL_PATTERN = /^https?:/u;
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
  const subscription = address.replace(PROTOCOL_PATTERN, 'webcal:');
  switch (device) {
    case CalendarDevice.ANDROID:
      return `<button class="button primary" type="button" data-calendar-send>${calendarTexts.computerLink}</button>`;
    case CalendarDevice.COMPUTER:
      return [
        linkHtml(withParameters(GOOGLE_ADDRESS, { cid: subscription }), calendarTexts.google, true),
        linkHtml(
          withParameters(OUTLOOK_ADDRESS, { name: copy.calendar.name, url: address }),
          calendarTexts.outlook,
          true,
        ),
        linkHtml(subscription, calendarTexts.mac, false),
        `<button class="button" type="button" data-calendar-copy>${calendarTexts.copy}</button>`,
      ].join('');
    case CalendarDevice.IPHONE:
      return `<a class="button primary" href="${escapedHtml(subscription)}">${calendarTexts.apple}</a>`;
  }
}

function linkHtml(address: string, text: string, isPage: boolean): string {
  const target = isPage ? ' rel="noopener noreferrer" target="_blank"' : '';
  return `<a class="button" href="${escapedHtml(address)}"${target}>${text}</a>`;
}

function withParameters(address: string, parameters: Readonly<Record<string, string>>): string {
  return `${address}?${String(new URLSearchParams(parameters))}`;
}
