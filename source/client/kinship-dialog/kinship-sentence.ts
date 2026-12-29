import { isViewer } from '#source/client/app/viewer';
import { hasUnionEnded } from '#source/client/family/family-side';
import { kinshipLabel } from '#source/client/family/kinship';
import { pathBetween } from '#source/client/family/kinship-path';
import { nameWithSurname } from '#source/client/family/names';
import { byGender, isFemale } from '#source/client/family/relatives';
import {
  kinshipCopyText,
  kinshipSentenceText,
  coupleText,
  marriedWords,
} from '#source/client/texts/kinship-dialog-texts';

export function kinshipSentence(subjectId: string, otherId: string): string {
  return kinshipSentenceText({
    hasUnionEnded: hasUnionEnded(subjectId, otherId),
    isSubjectFemale: isFemale(subjectId),
    kinship: kinshipLabel(otherId, subjectId),
    marriedWord: byGender(subjectId, marriedWords),
    otherName: isViewer(otherId) ? null : nameWithSurname(otherId),
    subjectName: isViewer(subjectId) ? null : nameWithSurname(subjectId),
  });
}

export function copiedKinship(firstId: string, secondId: string): string {
  const steps = pathBetween(firstId, secondId).map(({ id, spouse }) =>
    spouse == null ? nameWithSurname(id) : coupleText(nameWithSurname(id), nameWithSurname(spouse)),
  );
  return kinshipCopyText(kinshipSentence(secondId, firstId), steps);
}
