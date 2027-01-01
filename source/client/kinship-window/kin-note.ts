import type { FamilyDocument } from '#source/client/family/family-types';
import type { CommonAncestry } from '#source/client/family/kin-couples';
import { bloodRelation } from '#source/client/family/blood-kinship';
import { personOf } from '#source/client/family/family-store';
import { commonAncestry, isWeakAncestry } from '#source/client/family/kin-couples';
import { firstName } from '#source/client/family/names';
import { byGender, coupleIds, isFemale } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { descendantWords } from '#source/client/texts/generation-words';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';

export function kinNoteHtml(firstId: string, secondId: string): string | null {
  const ancestry = coupleIds(firstId).includes(secondId) ? commonAncestry(firstId, secondId) : null;
  if (ancestry == null) {
    return null;
  }
  const areCousins = Math.min(ancestry.firstDepth, ancestry.secondDepth) > 1;
  const title = areCousins ? kinCoupleTexts.coupleOfCousins : kinCoupleTexts.coupleOfRelatives;
  const text = kinSentence(firstId, secondId, ancestry);
  return `<div class="kin-note-space"><div class="kin-note"><b class="kin-note-title"><svg class="kin-note-sign" viewBox="0 0 24 10" aria-hidden="true"><path d="M0 2.5h24M0 7.5h24"/></svg>${title}</b><p>${escapedHtml(text)}</p>${licenseHtml(firstId, secondId)}</div></div>`;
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

function licenseHtml(firstId: string, secondId: string): string {
  const licenses = shownDocuments().flatMap((document) => {
    const isOfBoth = [firstId, secondId].every((id) => document.ownerIds.includes(id));
    const sentence = isOfBoth ? licenseSentence(document) : null;
    return sentence == null
      ? []
      : `<p>${escapedHtml(sentence)} <button class="kin-note-source" type="button" data-document="${document.id}">${kinCoupleTexts.seeRecord}</button></p>`;
  });
  return licenses.join('');
}

function licenseSentence({ modernText }: FamilyDocument): string | null {
  const [sentence = null] = modernText.match(kinCoupleTexts.licensePattern) ?? [];
  return sentence?.trim() ?? null;
}
