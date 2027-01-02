import type { LinkLevel } from '#source/client/family/link-level';
import type { PathLink } from '#source/client/family/proven-path';
import { isViewer } from '#source/client/app/viewer';
import { ancestorLevels } from '#source/client/family/ancestor-numbers';
import { isKnownPerson } from '#source/client/family/family-store';
import { kinshipOf } from '#source/client/family/kinship';
import { isWeakLinkBetween, parentageLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { pathLevel, pathStartId } from '#source/client/family/path-level';
import { provenPath } from '#source/client/family/proven-path';
import { byGender, partnerIds } from '#source/client/family/relatives';
import { ownerText, possessiveWords } from '#source/client/texts/documents-texts';
import { ancestorWords } from '#source/client/texts/generation-words';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipInSentence } from '#source/client/texts/kinship-words';

export function shownKinship(id: string): ShownKinship | null {
  const startId = pathStartId();
  const level = id === startId || !isKnownPerson(startId) ? null : pathLevel(id);
  const text = kinshipText(startId, id);
  return text == null || level == null
    ? null
    : { level, otherDegrees: otherDegrees(startId, id), text, weakLinks: weakLinksTo(startId, id) };
}

export function kinshipText(startId: string, id: string): string | null {
  const kinship = kinshipOf(startId, id);
  const ownerName = isViewer(startId) ? null : firstName(startId);
  return kinshipCopy.isNamed(kinship)
    ? ownerText({ kinship, ownerName, possessive: byGender(id, possessiveWords) })
    : null;
}

function otherDegrees(startId: string, id: string): ReadonlyArray<string> {
  const [, ...others] = ancestorLevels(startId, id);
  return others.map((level) => kinshipInSentence(byGender(id, ancestorWords(level))));
}

function pathTo(startId: string, id: string): ReadonlyArray<PathLink> {
  const paths = [id, ...partnerIds(id)].map((other) => provenPath(startId, other));
  return paths.find((path) => path != null) ?? [];
}

function weakLinksTo(startId: string, id: string): ReadonlyArray<PathLink> {
  return pathTo(startId, id).filter(
    ({ childId, parentId }) =>
      childId !== id && parentageLevel(childId) != null && isWeakLinkBetween(parentId, childId),
  );
}

type ShownKinship = {
  level: LinkLevel;
  otherDegrees: ReadonlyArray<string>;
  text: string;
  weakLinks: ReadonlyArray<PathLink>;
};
