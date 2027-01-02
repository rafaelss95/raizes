import type { LevelMove, LevelStep } from '#source/client/family/level-moves';
import { personOf } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { levelMove, levelSteps } from '#source/client/family/level-moves';
import { stepReason, stepWords } from '#source/client/family/level-step-words';
import { roleInList } from '#source/client/family/people-list';
import { shownLevelChanges } from '#source/client/levels/shown-level-changes';
import { levelDayText, levelMoveTexts } from '#source/client/texts/level-move-texts';

export function changedPerson(first: LevelStep, steps: ReadonlyArray<LevelStep>): ChangedPerson {
  const person = personOf(first.childId);
  return {
    id: person.id,
    move: levelMove(first),
    name: person.name,
    reasons: [...new Set(steps.map((step) => stepReason(person, step)))],
    role: roleInList(person.id),
    steps: steps.map(
      (step) => `${levelMoveTexts.moves[levelMove(step)]}. ${stepWords(person, step)}`,
    ),
  };
}

export function levelDays(): ReadonlyArray<LevelDay> {
  const steps = levelSteps(shownLevelChanges()).toSorted((one, other) =>
    other.createdAt.localeCompare(one.createdAt),
  );
  return [...groupedBy(steps, ({ createdAt }) => levelDayText(createdAt))].map(([day, listed]) => ({
    day,
    people: [...groupedBy(listed, ({ childId, createdAt }) => `${createdAt} ${childId}`).values()],
  }));
}

export type ChangedPerson = {
  id: string;
  move: LevelMove;
  name: string;
  reasons: ReadonlyArray<string>;
  role: string;
  steps: ReadonlyArray<string>;
};

export type LevelDay = { day: string; people: ReadonlyArray<ReadonlyArray<LevelStep>> };
