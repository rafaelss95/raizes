import { isViewer } from '#source/client/app/viewer';
import { bloodRelation, cousinLink } from '#source/client/family/blood-kinship';
import { hasUnionEnded } from '#source/client/family/family-side';
import { personOf } from '#source/client/family/family-store';
import { kinshipOf } from '#source/client/family/kinship';
import { pathBetween } from '#source/client/family/kinship-path';
import { firstName, nameWithSurname, shortPersonName } from '#source/client/family/names';
import { byGender, isFemale } from '#source/client/family/relatives';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import {
  cousinExplanationText,
  kinshipCopyText,
  kinshipSentenceText,
  coupleText,
  marriedWords,
} from '#source/client/texts/kinship-window-texts';
import { kinshipInSentence } from '#source/client/texts/kinship-words';

export function kinshipSentence(subjectId: string, otherId: string): string {
  return kinshipSentenceText({
    hasUnionEnded: hasUnionEnded(subjectId, otherId),
    isSubjectFemale: isFemale(subjectId),
    kinship: sentenceKinship(subjectId, otherId),
    marriedWord: byGender(subjectId, marriedWords),
    otherName: isViewer(otherId) ? null : nameWithSurname(otherId),
    subjectName: isViewer(subjectId) ? null : nameWithSurname(subjectId),
  });
}

export function cousinExplanation(subjectId: string, otherId: string): string | null {
  const link = cousinLink(otherId, subjectId);
  if (link == null || link.degree === 1) {
    return null;
  }
  const { cousin, cousinOfRoot } = link;
  const text = kinshipCopy.withDegree(byGender(cousin, kinshipCopy.cousin), 1);
  return cousinExplanationText({
    cousin: cousin === subjectId ? null : personBetween(cousin, cousin, subjectId),
    cousinOfOther:
      cousinOfRoot === otherId ? null : personBetween(cousinOfRoot, otherId, cousinOfRoot),
    isSubjectViewer: isViewer(subjectId),
    otherName: isViewer(otherId) ? null : firstName(otherId),
    word: { isFemale: isFemale(cousin), text },
  });
}

export function copiedKinship(firstId: string, secondId: string): string {
  const steps = pathBetween(firstId, secondId).map(({ id, spouse }) =>
    spouse == null ? nameWithSurname(id) : coupleText(nameWithSurname(id), nameWithSurname(spouse)),
  );
  return kinshipCopyText(kinshipSentence(firstId, secondId), steps);
}

function personBetween(personId: string, rootId: string, id: string): PersonBetween {
  const kinship = bloodRelation(rootId, id)?.kinship;
  return {
    isFemale: isFemale(id),
    kinship: kinship == null ? '' : kinshipInSentence(kinship),
    name: isViewer(personId) ? null : shortPersonName(personOf(personId)),
  };
}

function sentenceKinship(subjectId: string, otherId: string): string {
  const text = kinshipInSentence(kinshipOf(otherId, subjectId));
  const isFirstCousin = cousinLink(otherId, subjectId)?.degree === 1;
  return isFirstCousin && text === byGender(subjectId, kinshipCopy.cousin)
    ? kinshipCopy.withDegree(text, 1)
    : text;
}

type PersonBetween = { isFemale: boolean; kinship: string; name: string | null };
