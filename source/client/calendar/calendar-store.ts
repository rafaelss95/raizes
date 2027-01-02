import type { CalendarLink } from '#source/client/calendar/calendar-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { loadCalendarLink, saveMemories } from '#source/client/calendar/calendar-client';
import { copyText } from '#source/client/controls/clipboard';
import { calendarTexts } from '#source/client/texts/calendar-texts';

const GIVEN_UP = 'AbortError';
const startState: CalendarState = { failure: null, link: null, savingMemories: null };
export const calendarStore = new Store<CalendarState>(startState);

export function addressOf({ path }: CalendarLink): string {
  return new URL(path, location.origin).href;
}

export async function chooseMemories(hasMemories: boolean): Promise<void> {
  change({ savingMemories: hasMemories });
  const { failure, link } = await saveMemories(hasMemories);
  change({ link: link ?? calendarStore.current().link, savingMemories: null });
  pageAction('showToast')(
    failure ?? (hasMemories ? calendarTexts.memoriesOn : calendarTexts.memoriesOff),
  );
}

export async function copyAddress(link: CalendarLink): Promise<void> {
  await copyText(addressOf(link), calendarTexts);
}

export async function readCalendarLink(): Promise<void> {
  calendarStore.change(startState);
  change(await loadCalendarLink());
}

export async function sendToComputer(): Promise<void> {
  const url = `${location.origin}/?${WindowName.CALENDAR}`;
  if (!('share' in navigator)) {
    await copyText(url, calendarTexts);
    return;
  }
  try {
    await navigator.share({ title: calendarTexts.title, url });
  } catch (error) {
    const isGivenUp = error instanceof DOMException && error.name === GIVEN_UP;
    if (!isGivenUp) {
      await copyText(url, calendarTexts);
    }
  }
}

function change(changes: Partial<CalendarState>): void {
  calendarStore.change({ ...calendarStore.current(), ...changes });
}

type CalendarState = {
  failure: string | null;
  link: CalendarLink | null;
  savingMemories: boolean | null;
};
