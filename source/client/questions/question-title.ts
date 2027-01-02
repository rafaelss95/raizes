import type { Person } from '#source/client/family/family-types';
import type { Gap } from '#source/client/questions/gaps';
import type { SearchRoute } from '#source/client/questions/search-routes';
import { personOf } from '#source/client/family/family-store';
import { byGender, childIds, partnerIds } from '#source/client/family/relatives';
import { GapKind } from '#source/client/questions/gap-kind';
import { deceasedIds } from '#source/client/questions/gaps';
import { isExact } from '#source/client/questions/period';
import { collectionsAt } from '#source/client/questions/search-routes';
import {
  childWords,
  factQuestionText,
  gapTexts,
  guessedPlaceText,
  questionsTexts,
  officeTexts,
  parentageQuestionText,
  periodText,
  recordReasons,
  recordText,
  unprovenText,
} from '#source/client/texts/questions-texts';

const nameList = new Intl.ListFormat('pt-BR');

export function gapText({ isUnproven, kind }: Gap): string {
  return isUnproven ? unprovenText(gapTexts[kind]) : gapTexts[kind];
}

export function knownFacts(person: Person): ReadonlyArray<KnownFact> {
  const { baptism = '', birth = '', death = '', father, id, marriage = '', mother } = person;
  return [
    { label: questionsTexts.birth, text: birth },
    { label: questionsTexts.baptism, text: baptism },
    { label: questionsTexts.marriage, text: marriage },
    { label: questionsTexts.death, text: death },
    { label: questionsTexts.parents, text: namesOf([father, mother]) },
    { label: questionsTexts.partner, text: namesOf(partnerIds(id)) },
    { label: questionsTexts.children, text: namesOf(childIds(id)) },
  ].filter(({ text }) => text.length > 0);
}

export function questionTitle(
  { father, id, mother, name }: Person,
  gaps: ReadonlyArray<Gap>,
): string {
  const [main] = gaps;
  if (main == null) {
    return questionsTexts.anythingElse(name);
  } else if (main.kind === GapKind.PARENTAGE) {
    const parents = [father, mother];
    const hasLivingParent = deceasedIds(parents).length < parents.length;
    const names = hasLivingParent ? '' : namesOf(parents);
    return parentageQuestionText(name, byGender(id, childWords), names);
  }
  return factQuestionText(main.kind, name, main.isUnproven);
}

export function routeText({
  isGuessed,
  kind,
  office,
  period,
  personId,
  place,
}: SearchRoute): RouteText {
  const placeTexts = [
    isGuessed ? guessedPlaceText(place) : place,
    officeTexts[office],
    period == null ? '' : periodText(period, isExact(period)),
  ].filter((part) => part.length > 0);
  return {
    collections: collectionsAt(place),
    reason: recordReasons[kind],
    title: recordText(kind, office, personOf(personId).name),
    where: placeTexts.join(', '),
  };
}

function namesOf(ids: ReadonlyArray<string | undefined>): string {
  return nameList.format(deceasedIds(ids).map((id) => personOf(id).name));
}

export type KnownFact = { label: string; text: string };

export type RouteText = { collections: string; reason: string; title: string; where: string };
