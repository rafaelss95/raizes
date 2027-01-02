import type { Question } from '#source/client/questions/questions';
import { familySideColor } from '#source/client/family/family-side';
import { findPerson } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { QuestionSection } from '#source/client/questions/question-section';
import { gapText } from '#source/client/questions/question-title';
import { hypothesisCountText, missingText } from '#source/client/texts/questions-texts';

export function questionPeople({ hypotheses, personId }: Question): ReadonlyArray<string> {
  return personId == null ? hypotheses.flatMap(({ personIds = [] }) => personIds) : [personId];
}

export function questionRow({
  gaps,
  hypotheses,
  id,
  personId,
  section,
  title,
}: Question): QuestionRowTexts {
  const person = findPerson(personId);
  const [, ...others] = gaps;
  const details = [
    others.length === 0 ? '' : missingText(others.map((gap) => gapText(gap))),
    hypotheses.length === 0 || section === QuestionSection.HYPOTHESES
      ? ''
      : hypothesisCountText(hypotheses.length),
  ].filter((text) => text.length > 0);
  return {
    color: person == null ? 'var(--neutral)' : familySideColor(person.id),
    details,
    id,
    letters: person == null ? '?' : initials(person.name),
    title,
  };
}

type QuestionRowTexts = {
  color: string;
  details: ReadonlyArray<string>;
  id: string;
  letters: string;
  title: string;
};
