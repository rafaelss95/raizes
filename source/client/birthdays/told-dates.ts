import { StorageKey, storeText, storedText } from '#source/client/app/browser-storage';

export function rememberToldDate(id: string, date: ToldDate): void {
  const dates = new Map(readToldDates()).set(id, date);
  const stored = Object.fromEntries(dates);
  storeText(StorageKey.BIRTHDAYS, JSON.stringify(stored));
}

export function readToldDates(): ReadonlyMap<string, ToldDate> {
  return toldDatesFrom(storedText(StorageKey.BIRTHDAYS));
}

export function toldDatesFrom(text: string | null): ReadonlyMap<string, ToldDate> {
  const dates = new Map<string, ToldDate>();
  for (const [id, stored] of Object.entries(parsedObject(text))) {
    const values = new Map<string, unknown>(Object.entries(objectOf(stored)));
    const day = Number(values.get('day') ?? values.get('dia'));
    const month = Number(values.get('month') ?? values.get('mes'));
    const year = values.get('year') ?? values.get('ano');
    if (Number.isInteger(day) && Number.isInteger(month)) {
      dates.set(id, { day, month, year: typeof year === 'number' ? year : null });
    }
  }
  return dates;
}

function objectOf(value: unknown): object {
  return typeof value === 'object' && value != null ? value : {};
}

function parsedObject(text: string | null): object {
  try {
    const parsed: unknown = JSON.parse(text ?? '{}');
    return objectOf(parsed);
  } catch {
    return {};
  }
}

export type ToldDate = { day: number; month: number; year: number | null };
