import { VALUE_SEPARATOR } from '#source/client/app/window-values';

export enum Slot {
  FIRST = 'first',
  SECOND = 'second',
}

export function addressOf({ first, second }: KinshipPair): string {
  return [first, second].filter((id) => id != null).join(VALUE_SEPARATOR);
}

export function pairFrom(value: string): KinshipPair {
  const [first = null, second = null] = value.split(VALUE_SEPARATOR).filter((id) => id.length > 0);
  return pairOf(first, second);
}

export function pairOf(first: string | null, second: string | null): KinshipPair {
  return { choosing: emptySlot({ first, second }), first, second };
}

export function withPerson(pair: KinshipPair, id: string): KinshipPair {
  const { choosing } = pair;
  if (choosing == null) {
    return pair;
  }
  const { first, second } = pair;
  const isFirst = choosing === Slot.FIRST;
  return isFirst ? pairOf(id, second) : pairOf(first, id);
}

export function withSlot(pair: KinshipPair, slot: Slot): KinshipPair {
  const isClosing = pair.choosing === slot && emptySlot(pair) == null;
  return { ...pair, choosing: isClosing ? null : slot };
}

export function otherPerson({ choosing, first, second }: KinshipPair): string | null {
  const isFirst = choosing === Slot.FIRST;
  return isFirst ? second : first;
}

function emptySlot({ first, second }: ChosenPair): Slot | null {
  if (first == null) {
    return Slot.FIRST;
  }
  return second == null ? Slot.SECOND : null;
}

type ChoosingSlot = { choosing: Slot | null };

type ChosenPair = Record<Slot, string | null>;

export type KinshipPair = ChoosingSlot & ChosenPair;
