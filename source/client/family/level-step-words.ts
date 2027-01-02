import type { Person } from '#source/client/family/family-types';
import type { LevelStep } from '#source/client/family/level-moves';
import { FamilySide, ScaleLevel } from '#source/client/family/family-types';
import { LinkLevel, writtenParentLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { movedSidesText, movedStepText } from '#source/client/texts/level-move-texts';
import { levelTexts } from '#source/client/texts/level-texts';

export function stepReason(person: Person, { after, parentIds }: LevelStep): string {
  const note = person.notes.find((text) => confidenceTexts.isAboutParents(text));
  switch (after) {
    case ScaleLevel.CONFIRMED: {
      const isToldByFamily = parentIds.every(
        (parentId) => writtenParentLevel(person, parentId) === LinkLevel.FAMILY,
      );
      return levelTexts.meanings[isToldByFamily ? LinkLevel.FAMILY : LinkLevel.DOCUMENT];
    }
    case ScaleLevel.PROBABLE:
      return note == null
        ? levelTexts.meanings[LinkLevel.PROBABLE]
        : confidenceTexts.doubtIn(note).reason;
    case ScaleLevel.VERY_PROBABLE:
      return note == null
        ? levelTexts.meanings[LinkLevel.VERY_PROBABLE]
        : confidenceTexts.doubtIn(note).reason;
  }
}

export function stepWords(
  { father, mother }: Person,
  { after, before, parentIds }: LevelStep,
): string {
  const sides = [
    parentIds.includes(father ?? '') ? [FamilySide.FATHER] : [],
    parentIds.includes(mother ?? '') ? [FamilySide.MOTHER] : [],
  ].flat();
  return `${movedSidesText(sides)}: ${movedStepText(before, after)}`;
}
