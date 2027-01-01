import type { PathLink } from '#source/client/family/proven-path';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { findPerson } from '#source/client/family/family-store';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { parentIds } from '#source/client/family/relatives';

const CHILD_PLACE = -2;
export const FEWEST_MEETING_LINES = 2;
const PARENT_FACTOR = 2;
export const ROOT_NUMBER = 1;
const linesFrom = rememberedByPerson((rootId): ReadonlyMap<string, ReadonlyArray<AncestorLine>> => {
  const lines: AncestorLine[] = [{ ids: [rootId], number: ROOT_NUMBER }];
  for (const { ids, number } of lines) {
    const id = ids.at(-1) ?? rootId;
    const mother = findPerson(id)?.mother;
    for (const parentId of parentIds(id)) {
      const ownNumber = PARENT_FACTOR * number + Number(parentId === mother);
      lines.push({ ids: [...ids, parentId], number: ownNumber });
    }
  }
  const linesById = new Map<string, AncestorLine[]>();
  for (const line of lines) {
    const id = line.ids.at(-1) ?? rootId;
    linesById.set(id, [linesById.get(id) ?? [], line].flat());
  }
  return linesById;
});

export function ancestorLines(rootId: string, id: string): ReadonlyArray<AncestorLine> {
  return linesFrom(rootId).get(id) ?? [];
}

export function ancestorLevels(rootId: string, id: string): ReadonlyArray<number> {
  const levels = ancestorLines(rootId, id).map(({ ids }) => ids.length - 1);
  return [...new Set(levels)].toSorted((one, other) => one - other);
}

export function ancestorNumber(rootId: string, id: string): number | null {
  return ancestorLines(rootId, id).at(0)?.number ?? null;
}

export function isProbableLine({ ids }: AncestorLine): boolean {
  return linksOf(ids).some(({ childId, parentId }) => isWeakLinkBetween(parentId, childId));
}

export function meetingLineCount(rootId: string, id: string): number {
  const lines = ancestorLines(rootId, id);
  const children = new Set(lines.map(({ ids }) => ids.at(CHILD_PLACE)));
  return children.size >= FEWEST_MEETING_LINES ? lines.length : 0;
}

export function sharedStepCount(lines: ReadonlyArray<AncestorLine>): number {
  const [first] = lines;
  const split = first?.ids.findIndex((id, index) => lines.some(({ ids }) => ids[index] !== id));
  return Math.max(0, split ?? 0);
}

function linksOf(ids: ReadonlyArray<string>): ReadonlyArray<PathLink> {
  return ids.flatMap((childId, index) => {
    const parentId = ids[index + 1];
    return parentId == null ? [] : [{ childId, parentId }];
  });
}

export type AncestorLine = { ids: ReadonlyArray<string>; number: number };
