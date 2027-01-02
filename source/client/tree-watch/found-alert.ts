import type { AlertKind, TreeAlert } from '#source/client/tree-watch/alert-types';
import type { DateRange } from '#source/client/tree-watch/date-range';
import type { KnownFact } from '#source/client/tree-watch/known-life';

const HASH_BASE = 31;
const HASH_LIMIT = 4_294_967_291;
const ID_RADIX = 36;

export function foundAlert(
  kind: AlertKind,
  personIds: ReadonlyArray<string>,
  [one, other]: readonly [KnownFact, KnownFact],
  amount: number | null = null,
): TreeAlert {
  const parts = [one, other].map(({ range, side }) => [side.kind, side.subject.id, daysOf(range)]);
  return {
    amount,
    id: `${kind}-${hashOf(JSON.stringify([personIds, parts]))}`,
    kind,
    personIds,
    sides: [one.side, other.side],
  };
}

function daysOf({ earliest, latest }: DateRange): string {
  return `${String(Math.round(earliest))} ${String(Math.round(latest))}`;
}

function hashOf(text: string): string {
  let hash = 0;
  for (const character of text) {
    hash = (hash * HASH_BASE + (character.codePointAt(0) ?? 0)) % HASH_LIMIT;
  }
  return hash.toString(ID_RADIX);
}
