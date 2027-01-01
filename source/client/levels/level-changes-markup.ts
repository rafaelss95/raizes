import type { LevelStep } from '#source/client/family/level-moves';
import type { ListSection } from '#source/client/windows/growing-list';
import { personOf } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { levelMove, levelSteps } from '#source/client/family/level-moves';
import { stepReason, stepWords } from '#source/client/family/level-step-words';
import { roleInList } from '#source/client/family/people-list';
import { levelArrowHtml } from '#source/client/levels/level-arrow';
import { shownLevelChanges } from '#source/client/levels/shown-level-changes';
import { escapedHtml } from '#source/client/page/dom';
import { levelDayText, levelMoveTexts } from '#source/client/texts/level-move-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';
import { plainSection } from '#source/client/windows/growing-list';

export function levelChangeList(): ReadonlyArray<ListSection> {
  const steps = levelSteps(shownLevelChanges()).toSorted((one, other) =>
    other.createdAt.localeCompare(one.createdAt),
  );
  if (steps.length === 0) {
    const { empty: title, emptyHint: hint } = levelMoveTexts;
    return [plainSection(emptyListHtml({ drawing: EmptyDrawing.LEAF, hint, title }))];
  }
  return [...groupedBy(steps, ({ createdAt }) => levelDayText(createdAt))].map(([day, listed]) => {
    const people = [...groupedBy(listed, ({ childId, createdAt }) => `${createdAt} ${childId}`)];
    return {
      closing: '</ul></section>',
      opening: `<section class="question-section"><h3 class="question-section-title">${day} <small class="question-count">${String(people.length)}</small></h3><ul class="suggestion-rows" data-rows>`,
      rows: people.flatMap(([, ownSteps]) => {
        const [first] = ownSteps;
        return first == null ? [] : [(): string => rowHtml(first, ownSteps)];
      }),
    };
  });
}

function detailHtml(name: string, text: string): string {
  return `<small class="${name}">${escapedHtml(text)}</small>`;
}

function rowHtml(first: LevelStep, steps: ReadonlyArray<LevelStep>): string {
  const person = personOf(first.childId);
  const role = roleInList(person.id);
  const reasons = new Set(steps.map((step) => stepReason(person, step)));
  const details = [
    role.length === 0 ? [] : detailHtml('suggestion-detail', role),
    steps.map((step) =>
      detailHtml(
        'level-change-step',
        `${levelMoveTexts.moves[levelMove(step)]}. ${stepWords(person, step)}`,
      ),
    ),
    [...reasons].map((reason) => detailHtml('level-change-reason', reason)),
  ].flat();
  return `<li class="suggestion-item"><button class="level-change suggestion-row" data-person="${person.id}" type="button">${levelArrowHtml(levelMove(first))}<span><b class="suggestion-title">${escapedHtml(person.name)}</b>${details.join('')}</span></button></li>`;
}
