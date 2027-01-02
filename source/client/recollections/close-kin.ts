import type { Person } from '#source/client/family/family-types';
import { bloodRelation } from '#source/client/family/blood-kinship';
import { personOf } from '#source/client/family/family-store';
import {
  areFormerSpouses,
  childIds,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';
import { birthPeriod, deathPeriod } from '#source/client/questions/periods';

const FARTHEST_STEP_COUNT = 3;
const FIRST_MEMORY_AGE = 8;
const LONGEST_WRITTEN_PERIOD = 4;
const SIBLING_STEP_COUNT = 2;
const USUAL_LIFE = 75;

export function closeKin(viewerId: string): ReadonlyMap<string, number> {
  const distances = new Map([[viewerId, 0]]);
  const steps: Step[] = [{ distance: 0, hasGoneDown: false, id: viewerId }];
  for (const step of steps) {
    for (const next of stepsFrom(step)) {
      if (next.distance > FARTHEST_STEP_COUNT || distances.has(next.id)) {
        continue;
      }
      distances.set(next.id, next.distance);
      steps.push(next);
    }
  }
  return distances;
}

export function hasKnown(viewerId: string, { id, isDeceased }: Person, distance: number): boolean {
  if (isDeceased !== true || distance <= 1) {
    return true;
  } else if (distance === FARTHEST_STEP_COUNT && bloodRelation(viewerId, id) == null) {
    return false;
  }
  const birth = birthPeriod(viewerId);
  const lastYear = likelyLastYear(id);
  return birth == null || lastYear == null
    ? distance < FARTHEST_STEP_COUNT
    : birth.from + FIRST_MEMORY_AGE <= lastYear;
}

function likelyLastYear(id: string): number | null {
  const death = deathPeriod(id);
  const birth = birthPeriod(id);
  if (death == null || birth == null) {
    return death?.to ?? null;
  }
  return death.to - death.from > LONGEST_WRITTEN_PERIOD
    ? Math.min(death.to, birth.to + USUAL_LIFE)
    : death.to;
}

function stepsFrom({ distance, hasGoneDown, id }: Step): ReadonlyArray<Step> {
  const partners = partnerIds(id).filter((partner) => !areFormerSpouses(id, partner));
  const nextStep = (next: string, length: number, isDown: boolean): Step => ({
    distance: distance + length,
    hasGoneDown: hasGoneDown || isDown,
    id: personOf(next).id,
  });
  return [
    partners.map((next) => nextStep(next, 1, false)),
    hasGoneDown ? [] : parentIds(id).map((next) => nextStep(next, 1, false)),
    childIds(id).map((next) => nextStep(next, 1, true)),
    siblingsWithoutParents(id).map((next) => nextStep(next, SIBLING_STEP_COUNT, true)),
  ].flat();
}

type Step = { distance: number; hasGoneDown: boolean; id: string };
