import type { randomUUID } from 'node:crypto';
import { instantFrom } from '@rafaelss95/toolkit/parsed-date';

export const SCREEN_MOMENT = '2026-05-20T15:00:00.000Z';
const FIRST_ID = 2_684_354_560;
const ID_RADIX = 16;
const RealDate = Date;
const clock = { idCount: 0, moment: instantFrom(SCREEN_MOMENT).getTime() };

export function freezeClock(): void {
  const frozen = new Proxy(RealDate, {
    construct: (target, parameters: ReadonlyArray<unknown>): Date =>
      parameters.length === 0
        ? new RealDate(clock.moment)
        : Reflect.construct<unknown[], Date>(target, parameters),
    get: (target, name): unknown =>
      name === 'now' ? (): number => clock.moment : Reflect.get(target, name),
  });
  Object.defineProperty(globalThis, 'Date', { value: frozen });
  crypto.randomUUID = (): ReturnType<typeof randomUUID> => {
    clock.idCount += 1;
    return `${(FIRST_ID + clock.idCount).toString(ID_RADIX)}-0000-4000-8000-000000000000`;
  };
}

export function moveClock(moment: string): void {
  clock.moment = instantFrom(moment).getTime();
}
