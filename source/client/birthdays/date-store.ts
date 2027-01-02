import type { TypedDate } from '#source/client/birthdays/birth-date';
import { StorageKey, storeText } from '#source/client/app/browser-storage';
import { Store } from '#source/client/app/store';
import { sentDate, toldDateFrom } from '#source/client/birthdays/date-delivery';
import { rememberToldDate } from '#source/client/birthdays/told-dates';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';

export const dateStore = new Store<DateState>({ openId: null, savedCounts: new Map() });

export function closeDateForm(): void {
  dateStore.change({ ...dateStore.current(), openId: null });
}

export async function saveDate({ author, date, id }: ToldBirthday): Promise<string | null> {
  const answer = await deliveredDate(id, author, date);
  if (!answer.isAccepted) {
    return answer.problem ?? birthdaysCopy.failure;
  }
  rememberToldDate(id, toldDateFrom(date));
  storeText(StorageKey.AUTHOR, author);
  const { openId, savedCounts } = dateStore.current();
  dateStore.change({
    openId: openId === id ? null : openId,
    savedCounts: new Map(savedCounts).set(id, (savedCounts.get(id) ?? 0) + 1),
  });
  return null;
}

export function toggleDateForm(id: string): void {
  const state = dateStore.current();
  dateStore.change({ ...state, openId: state.openId === id ? null : id });
}

async function deliveredDate(id: string, author: string, date: TypedDate): Promise<DeliveryAnswer> {
  try {
    return await sentDate(id, author, date);
  } catch {
    return { isAccepted: false, problem: birthdaysCopy.connectionFailure };
  }
}

type DateState = { openId: string | null; savedCounts: ReadonlyMap<string, number> };

type DeliveryAnswer = { isAccepted: boolean; problem: string | null };

type ToldBirthday = { author: string; date: TypedDate; id: string };
