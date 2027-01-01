import type {
  FamilyUpdate,
  LevelChange,
  Person,
  UpdateSubject,
} from '#source/client/family/family-types';
import type { LevelStep } from '#source/client/family/level-moves';
import { SubjectKind } from '#source/client/family/family-types';
import { groupedBy } from '#source/client/family/grouped';
import { levelMove, LevelMove, levelSteps } from '#source/client/family/level-moves';
import { stepReason, stepWords } from '#source/client/family/level-step-words';
import {
  levelsMovedText,
  movedNamesText,
  movedOneText,
  risenAndFallenText,
} from '#source/client/texts/level-move-texts';

const LEVELS_UPDATE_PREFIX = 'level-changes-';
const OTHER_THAN_DIGIT_PATTERN = /\D/gu;

export function levelUpdates(
  changes: ReadonlyArray<LevelChange>,
  people: ReadonlyArray<Person>,
): ReadonlyArray<FamilyUpdate> {
  const personById = new Map(people.map((person) => [person.id, person]));
  return [...groupedBy(changes, ({ createdAt }) => createdAt)].map(([createdAt, listed]) => {
    const moved = [...new Set(listed.map(({ childId }) => childId))].flatMap(
      (id) => personById.get(id) ?? [],
    );
    const [first, ...others] = moved;
    const words =
      first != null && others.length === 0
        ? onePersonUpdate(first, listed)
        : peopleUpdate(moved, listed, createdAt);
    const id = `${LEVELS_UPDATE_PREFIX}${createdAt.replaceAll(OTHER_THAN_DIGIT_PATTERN, '')}`;
    return { createdAt, detail: words.detail, id, subject: words.subject, title: words.title };
  });
}

function isFall(step: LevelStep): boolean {
  return levelMove(step) === LevelMove.DOWN;
}

function onePersonUpdate(person: Person, changes: ReadonlyArray<LevelChange>): UpdateWords {
  const steps = levelSteps(changes);
  const reasons = new Set(steps.map((step) => stepReason(person, step)));
  return {
    detail: [steps.map((step) => `${stepWords(person, step)}.`), [...reasons]].flat().join(' '),
    subject: { id: person.id, kind: SubjectKind.PERSON },
    title: movedOneText(person.name, new Set(steps.map((step) => levelMove(step)))),
  };
}

function peopleUpdate(
  people: ReadonlyArray<Person>,
  changes: ReadonlyArray<LevelChange>,
  createdAt: string,
): UpdateWords {
  const falls = levelSteps(changes).filter((step) => isFall(step));
  const fallenIds = new Set(falls.map(({ childId }) => childId));
  const risenCount = people.length - fallenIds.size;
  const names = movedNamesText(people.map(({ name }) => name));
  const isMixed = risenCount > 0 && fallenIds.size > 0;
  return {
    detail: isMixed ? `${risenAndFallenText(risenCount, fallenIds.size)}: ${names}.` : `${names}.`,
    subject: { id: createdAt, kind: SubjectKind.LEVELS },
    title: levelsMovedText(risenCount, fallenIds.size),
  };
}

type UpdateWords = { detail: string; subject: UpdateSubject; title: string };
