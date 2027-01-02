import type { FamilyDocument } from '#source/client/family/family-types';
import type { CommonAncestry } from '#source/client/family/kin-couples';
import { bloodRelation } from '#source/client/family/blood-kinship';
import { personOf } from '#source/client/family/family-store';
import { commonAncestry, isWeakAncestry } from '#source/client/family/kin-couples';
import { firstName } from '#source/client/family/names';
import { byGender, coupleIds, isFemale } from '#source/client/family/relatives';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { descendantWords } from '#source/client/texts/generation-words';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';

export function kinNote(firstId: string, secondId: string): KinNote | null {
  const ancestry = coupleIds(firstId).includes(secondId) ? commonAncestry(firstId, secondId) : null;
  if (ancestry == null) {
    return null;
  }
  const areCousins = Math.min(ancestry.firstDepth, ancestry.secondDepth) > 1;
  return {
    licenses: licensesOf(firstId, secondId),
    text: kinSentence(firstId, secondId, ancestry),
    title: areCousins ? kinCoupleTexts.coupleOfCousins : kinCoupleTexts.coupleOfRelatives,
  };
}

function isCouple([first = '', second = '', ...others]: ReadonlyArray<string>): boolean {
  return others.length === 0 && coupleIds(first).includes(second);
}

function kinSentence(firstId: string, secondId: string, ancestry: CommonAncestry): string {
  const { ancestorIds, degree, firstDepth, secondDepth } = ancestry;
  const ids = [firstId, secondId];
  const names = ancestorIds.map((id) => personOf(id).name);
  const state = {
    ancestors: kinCoupleTexts.ofAncestors(names, isCouple(ancestorIds)),
    isPast: ids.some((id) => personOf(id).isDeceased === true),
    isProbable: isWeakAncestry(ids, ancestry),
  };
  if (firstDepth === secondDepth) {
    const kinship = kinCoupleTexts.cousins(
      ids.every((id) => isFemale(id)),
      degree,
    );
    return kinCoupleTexts.sentenceOfBoth({
      ...state,
      kinship,
      word: descendantWords(firstDepth).plural,
    });
  }
  return kinCoupleTexts.sentence({
    ...state,
    descents: [
      { name: firstName(firstId), word: byGender(firstId, descendantWords(firstDepth)) },
      { name: firstName(secondId), word: byGender(secondId, descendantWords(secondDepth)) },
    ],
    kinship: closeKinship(firstId, secondId, ancestry),
  });
}

function closeKinship(
  firstId: string,
  secondId: string,
  { firstDepth, secondDepth }: CommonAncestry,
): string | null {
  const first = bloodRelation(secondId, firstId)?.kinship;
  const second = bloodRelation(firstId, secondId)?.kinship;
  return Math.min(firstDepth, secondDepth) > 1 || first == null || second == null
    ? null
    : kinCoupleTexts.relatives(first, second);
}

function licenseSentence({ modernText }: FamilyDocument): string | null {
  const [sentence = null] = modernText.match(kinCoupleTexts.licensePattern) ?? [];
  return sentence?.trim() ?? null;
}

function licensesOf(firstId: string, secondId: string): ReadonlyArray<License> {
  return shownDocuments().flatMap((document) => {
    const isOfBoth = [firstId, secondId].every((id) => document.ownerIds.includes(id));
    const sentence = isOfBoth ? licenseSentence(document) : null;
    return sentence == null ? [] : [{ documentId: document.id, sentence }];
  });
}

export type KinNote = { licenses: ReadonlyArray<License>; text: string; title: string };

type License = { documentId: string; sentence: string };
