import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { FamilyUpdate, Hypothesis, Person } from '#source/client/family/family-types';
import type { Gap } from '#source/client/mysteries/gaps';
import type { SearchRoute } from '#source/client/mysteries/search-routes';
import { family, findPerson } from '#source/client/family/family-store';
import { ancestorDepths } from '#source/client/family/relatives';
import { GapKind } from '#source/client/mysteries/gap-kind';
import { gapsOf } from '#source/client/mysteries/gaps';
import { mysteryQuestion } from '#source/client/mysteries/mystery-question';
import { MysterySection } from '#source/client/mysteries/mystery-section';
import { searchRoutes } from '#source/client/mysteries/search-routes';

const sectionOfGap = {
  [GapKind.BIRTH]: MysterySection.FACTS,
  [GapKind.DEATH]: MysterySection.FACTS,
  [GapKind.FATHER]: MysterySection.PARENTS,
  [GapKind.MARRIAGE]: MysterySection.FACTS,
  [GapKind.MOTHER]: MysterySection.PARENTS,
  [GapKind.PARENTAGE]: MysterySection.PARENTAGE,
  [GapKind.PARENTS]: MysterySection.PARENTS,
} satisfies Record<GapKind, MysterySection>;

export function isStillWaiting(mysteryId: string, sentAt: string): boolean {
  const { hypotheses, updates = [] } = family();
  const hypothesis = hypotheses.find(({ id }) => id === mysteryId);
  const subjects = new Set([mysteryId, ...(hypothesis?.personIds ?? [])]);
  return !updates.some(
    (update) =>
      momentOf(update.createdAt) > momentOf(sentAt) &&
      subjectsOfUpdate(update).some((id) => subjects.has(id)),
  );
}

export function mysteries(): ReadonlyArray<Mystery> {
  const { hypotheses, people, startPersonId } = family();
  const depths = ancestorDepths(startPersonId);
  const ofPeople = people
    .flatMap((person) =>
      isSearched(person) && gapsOf(person).length > 0 ? [mysteryOf(person)] : [],
    )
    .toSorted(
      (one, other) =>
        depthIn(depths, one) - depthIn(depths, other) || gapOrder(one) - gapOrder(other),
    );
  const answered = new Set(ofPeople.map(({ id }) => id));
  const alone = hypotheses.flatMap((hypothesis) =>
    (hypothesis.personIds ?? []).some((id) => answered.has(id))
      ? []
      : [hypothesisMystery(hypothesis)],
  );
  return [ofPeople, alone].flat();
}

export function mysteryFor(id: string): Mystery | null {
  const { hypotheses, people } = family();
  const linkedIds = hypotheses.find((hypothesis) => hypothesis.id === id)?.personIds ?? [];
  const listed = mysteries();
  const found =
    listed.find((mystery) => mystery.id === id) ??
    listed.find((mystery) => linkedIds.includes(mystery.id));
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
  return person == null ? null : mysteryOf(person);
}

function depthIn(depths: ReadonlyMap<string, number>, { id }: Mystery): number {
  return depths.get(id) ?? Infinity;
}

function gapOrder({ gaps }: Mystery): number {
  const [main] = gaps;
  return main == null ? 0 : Object.values(GapKind).indexOf(main.kind);
}

function hypothesisMystery(hypothesis: Hypothesis): Mystery {
  const { id, title } = hypothesis;
  return {
    gaps: [],
    hypotheses: [hypothesis],
    id,
    personId: null,
    question: title,
    routes: [],
    section: MysterySection.HYPOTHESES,
  };
}

function isSearched({ isDeceased, isPlaceholder }: Person): boolean {
  return isDeceased === true && isPlaceholder !== true;
}

function momentOf(text: string): number {
  return instantOrNull(text)?.getTime() ?? 0;
}

function mysteryOf(person: Person): Mystery {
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
    question: mysteryQuestion(person, gaps),
    routes,
    section: hasClue ? sectionOf(person, gaps) : MysterySection.UNKNOWN,
  };
}

function sectionOf({ id }: Person, gaps: ReadonlyArray<Gap>): MysterySection {
  const { startPersonId } = family();
  if (!ancestorDepths(startPersonId).has(id)) {
    return MysterySection.RELATIVES;
  }
  const [main] = gaps;
  return main == null ? MysterySection.FACTS : sectionOfGap[main.kind];
}

function subjectsOfUpdate({
  documentId,
  hypothesisId,
  personId,
}: FamilyUpdate): ReadonlyArray<string> {
  const { documents, hypotheses } = family();
  return [
    hypothesisId ?? [],
    personId ?? [],
    documents.flatMap((each) =>
      each.id === documentId ? [each.personId, each.partnerId ?? []].flat() : [],
    ),
    hypotheses.flatMap(({ id, personIds = [] }) => (id === hypothesisId ? personIds : [])),
  ].flat();
}

export type Mystery = {
  gaps: ReadonlyArray<Gap>;
  hypotheses: ReadonlyArray<Hypothesis>;
  id: string;
  personId: string | null;
  question: string;
  routes: ReadonlyArray<SearchRoute>;
  section: MysterySection;
};
