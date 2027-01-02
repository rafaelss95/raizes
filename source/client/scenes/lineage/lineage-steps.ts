import type { ShownHandwriting } from '#source/client/family/handwriting';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { shownHandwriting } from '#source/client/family/handwriting';
import { isWeakLevel, LinkLevel } from '#source/client/family/link-level';
import { linkLevel } from '#source/client/family/path-level';
import { parentIds } from '#source/client/family/relatives';

const FEWEST_STEPS = 2;
const FEWEST_STEPS_OF_LINE = 4;
const MOST_NEAR_STEPS = 9;
const emptyLineage: Lineage = { isConfirmed: false, isLine: false, steps: [] };
export const lineageOf = rememberedByPerson((startId): Lineage => {
  const lines = writtenLines(startId);
  const [longest] = lines.toSorted((one, other) => other.steps.length - one.steps.length);
  if (longest != null && longest.steps.length >= FEWEST_STEPS_OF_LINE) {
    return { ...longest, isLine: true };
  }
  const nearest = new Map<string, LineageStep>();
  for (const { steps } of lines) {
    const step = steps.at(-1);
    if (step != null && !nearest.has(step.id)) {
      nearest.set(step.id, step);
    }
  }
  return nearest.size < FEWEST_STEPS
    ? emptyLineage
    : { ...emptyLineage, steps: [...nearest.values()].slice(0, MOST_NEAR_STEPS) };
});

function writtenLines(startId: string): ReadonlyArray<WrittenLine> {
  const lines: WrittenLine[] = [{ depth: 0, id: startId, isConfirmed: true, steps: [] }];
  for (const { depth, id: childId, isConfirmed, steps } of lines) {
    for (const id of parentIds(childId)) {
      const level = linkLevel({ childId, parentId: id });
      if (isWeakLevel(level)) {
        continue;
      }
      const handwriting = shownHandwriting(id);
      const step = handwriting == null ? [] : { childId, depth: depth + 1, handwriting, id };
      lines.push({
        depth: depth + 1,
        id,
        isConfirmed: isConfirmed && level === LinkLevel.DOCUMENT,
        steps: [steps, step].flat(),
      });
    }
  }
  return lines.filter(({ id, steps }) => steps.at(-1)?.id === id);
}

export type Lineage = { isConfirmed: boolean; isLine: boolean; steps: ReadonlyArray<LineageStep> };

export type LineageStep = {
  childId: string;
  depth: number;
  handwriting: ShownHandwriting;
  id: string;
};

type WrittenLine = {
  depth: number;
  id: string;
  isConfirmed: boolean;
  steps: ReadonlyArray<LineageStep>;
};
