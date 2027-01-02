import { calendarTexts } from '#source/client/texts/calendar-texts';
import { copy } from '#source/copy';

const GOOGLE_ADDRESS = 'https://calendar.google.com/calendar/render';
const OUTLOOK_ADDRESS = 'https://outlook.live.com/calendar/0/addfromweb';
const PROTOCOL_PATTERN = /^https?:/u;

export function calendarPages(address: string): ReadonlyArray<CalendarPage> {
  const subscription = subscriptionAddress(address);
  return [
    {
      address: withParameters(GOOGLE_ADDRESS, { cid: subscription }),
      isNewTab: true,
      text: calendarTexts.google,
    },
    {
      address: withParameters(OUTLOOK_ADDRESS, { name: copy.calendar.name, url: address }),
      isNewTab: true,
      text: calendarTexts.outlook,
    },
    { address: subscription, isNewTab: false, text: calendarTexts.mac },
  ];
}

export function subscriptionAddress(address: string): string {
  return address.replace(PROTOCOL_PATTERN, 'webcal:');
}

function withParameters(address: string, parameters: Readonly<Record<string, string>>): string {
  return `${address}?${String(new URLSearchParams(parameters))}`;
}

export type CalendarPage = { address: string; isNewTab: boolean; text: string };
