import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { PreparationStep } from '#source/client/app/preparation-step';
import type { FamilyUpdate, Hypothesis, Person } from '#source/client/family/family-types';
import type { Gap } from '#source/client/questions/gaps';
import type { SearchRoute } from '#source/client/questions/search-routes';
import { rememberedByFamily, rememberedByPerson } from '#source/client/family/family-memory';
import { family, findPerson, personOf } from '#source/client/family/family-store';
import { SubjectKind } from '#source/client/family/family-types';
import { ancestorDepths } from '#source/client/family/relatives';
import { GapKind } from '#source/client/questions/gap-kind';
import { gapsOf } from '#source/client/questions/gaps';
import { QuestionSection } from '#source/client/questions/question-section';
import { questionTitle } from '#source/client/questions/question-title';
import { searchRoutes } from '#source/client/questions/search-routes';

const sectionOfGap = {
  [GapKind.BIRTH]: QuestionSection.FACTS,
  [GapKind.DEATH]: QuestionSection.FACTS,
  [GapKind.FATHER]: QuestionSection.PARENTS,
  [GapKind.MARRIAGE]: QuestionSection.FACTS,
  [GapKind.MOTHER]: QuestionSection.PARENTS,
  [GapKind.PARENTAGE]: QuestionSection.PARENTAGE,
  [GapKind.PARENTS]: QuestionSection.PARENTS,
} satisfies Record<GapKind, QuestionSection>;
const openQuestion = rememberedByPerson((id): Question | null => {
  const person = personOf(id);
  return isSearched(person) && gapsOf(person).length > 0 ? questionOf(person) : null;
});
export const questions = rememberedByFamily((): ReadonlyArray<Question> => {
  const { hypotheses, people, startPersonId } = family();
  const depths = ancestorDepths(startPersonId);
  const ofPeople = people
    .flatMap(({ id }) => openQuestion(id) ?? [])
    .toSorted(
      (one, other) =>
        depthIn(depths, one) - depthIn(depths, other) || gapOrder(one) - gapOrder(other),
    );
  const answered = new Set(ofPeople.map(({ id }) => id));
  const alone = hypotheses.flatMap((hypothesis) =>
    (hypothesis.personIds ?? []).some((id) => answered.has(id))
      ? []
      : [hypothesisQuestion(hypothesis)],
  );
  return [ofPeople, alone].flat();
});

export function isStillWaiting(questionId: string, sentAt: string): boolean {
  const { hypotheses, updates = [] } = family();
  const hypothesis = hypotheses.find(({ id }) => id === questionId);
  const subjects = new Set([questionId, ...(hypothesis?.personIds ?? [])]);
  return !updates.some(
    (update) =>
      momentOf(update.createdAt) > momentOf(sentAt) &&
      subjectsOfUpdate(update).some((id) => subjects.has(id)),
  );
}

export function questionFor(id: string): Question | null {
  const { hypotheses, people } = family();
  const linkedIds = hypotheses.find((hypothesis) => hypothesis.id === id)?.personIds ?? [];
  const listed = questions();
  const found =
    listed.find((question) => question.id === id) ??
    listed.find((question) => linkedIds.includes(question.id));
  if (found != null) {
    return found;
  }
  const person = [
    findPerson(id) ?? [],
    people.filter(({ researchIds = [] }) => researchIds.includes(id)),
    linkedIds.flatMap((linkedId) => findPerson(linkedId) ?? []),
  ]
    .flat()
    .find((candidate) => isSearched(candidate));
  return person == null ? null : questionOf(person);
}

export function questionSteps(): ReadonlyArray<PreparationStep> {
  const ofPeople = family().people.map(({ id }) => (): void => {
    openQuestion(id);
  });
  return [
    ...ofPeople,
    (): void => {
      questions();
    },
  ];
}

function depthIn(depths: ReadonlyMap<string, number>, { id }: Question): number {
  return depths.get(id) ?? Infinity;
}

function gapOrder({ gaps }: Question): number {
  const [main] = gaps;
  return main == null ? 0 : Object.values(GapKind).indexOf(main.kind);
}

function hypothesisQuestion(hypothesis: Hypothesis): Question {
  const { id, title } = hypothesis;
  return {
    gaps: [],
    hypotheses: [hypothesis],
    id,
    personId: null,
    routes: [],
    section: QuestionSection.HYPOTHESES,
    title,
  };
}

function isSearched({ isDeceased, isPlaceholder }: Person): boolean {
  return isDeceased === true && isPlaceholder !== true;
}

function momentOf(text: string): number {
  return instantOrNull(text)?.getTime() ?? 0;
}

function peopleOfHypothesis(hypothesisId: string): ReadonlyArray<string> {
  return family().hypotheses.find(({ id }) => id === hypothesisId)?.personIds ?? [];
}

function questionOf(person: Person): Question {
  const { id } = person;
  const gaps = gapsOf(person);
  const hypotheses = family().hypotheses.filter(({ personIds = [] }) => personIds.includes(id));
  const routes = searchRoutes(id, gaps);
  const hasClue = routes.length > 0 || hypotheses.length > 0;
  return {
    gaps,
    hypotheses,
    id,
    personId: id,
    routes,
    section: hasClue ? sectionOf(person, gaps) : QuestionSection.UNKNOWN,
    title: questionTitle(person, gaps),
  };
}

function sectionOf({ id }: Person, gaps: ReadonlyArray<Gap>): QuestionSection {
  const { startPersonId } = family();
  if (!ancestorDepths(startPersonId).has(id)) {
    return QuestionSection.RELATIVES;
  }
  const [main] = gaps;
  return main == null ? QuestionSection.FACTS : sectionOfGap[main.kind];
}

function subjectsOfUpdate({ subject }: FamilyUpdate): ReadonlyArray<string> {
  const { documents } = family();
  switch (subject?.kind) {
    case SubjectKind.DOCUMENT:
      return documents.find(({ id }) => id === subject.id)?.ownerIds ?? [];
    case SubjectKind.HYPOTHESIS:
      return [subject.id, ...peopleOfHypothesis(subject.id)];
    case SubjectKind.LEVELS:
      return [];
    case SubjectKind.PERSON:
      return [subject.id];
    case undefined:
      return [];
  }
}

export type Question = {
  gaps: ReadonlyArray<Gap>;
  hypotheses: ReadonlyArray<Hypothesis>;
  id: string;
  personId: string | null;
  routes: ReadonlyArray<SearchRoute>;
  section: QuestionSection;
  title: string;
};
