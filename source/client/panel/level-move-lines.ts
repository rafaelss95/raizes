import type { Person, ScaleLevel } from '#source/client/family/family-types';
import type { LevelStep } from '#source/client/family/level-moves';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { isGuest, personOf } from '#source/client/family/family-store';
import { levelMove, levelSteps, scaleLevelOf } from '#source/client/family/level-moves';
import { stepWords } from '#source/client/family/level-step-words';
import { parentLevel } from '#source/client/family/link-level';
import { levelArrowHtml } from '#source/client/levels/level-arrow';
import { shownLevelChanges } from '#source/client/levels/shown-level-changes';
import { elementOf, escapedHtml } from '#source/client/page/dom';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { levelMoveText, levelMoveTexts } from '#source/client/texts/level-move-texts';

export function startLevelMoveLines(): void {
  registerPageActions({ showLevelMoves });
}

function lastSteps(id: string): ReadonlyArray<LevelStep> {
  const ordered = shownLevelChanges()
    .filter(({ childId }) => childId === id)
    .toSorted((one, other) => one.createdAt.localeCompare(other.createdAt));
  const lastByParent = new Map(ordered.map((change) => [change.parentId, change]));
  return levelSteps(
    [...lastByParent.values()].filter(({ after, parentId }) => holds(parentId, id, after)),
  );
}

function holds(parentId: string, childId: string, level: ScaleLevel): boolean {
  const now = parentLevel(parentId, childId);
  return now != null && scaleLevelOf(now) === level;
}

function showLevelMoves(id: string): void {
  const place =
    isGuest() || viewState.selectedId !== id ? null : elementOf('level-moves', HTMLElement);
  if (place != null) {
    const person = personOf(id);
    const lines = lastSteps(id).map((step) => stepHtml(person, step));
    place.innerHTML =
      lines.length === 0 ? '' : detailLineHtml(levelMoveTexts.heading, lines.join(''));
    place.hidden = lines.length === 0;
  }
}

function stepHtml(person: Person, step: LevelStep): string {
  const move = levelMove(step);
  return `<div class="level-moved">${levelArrowHtml(move)}<span><b class="link-level-name">${levelMoveText(move, step.createdAt)}</b><small class="level-step">${escapedHtml(stepWords(person, step))}</small></span></div>`;
}
