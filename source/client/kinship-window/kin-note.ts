import type { FamilyDocument } from '#source/client/family/family-types';
import { personOf } from '#source/client/family/family-store';
import { commonAncestry } from '#source/client/family/kin-couples';
import { coupleIds } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { kinState } from '#source/client/panel/kin-couple-lines';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { listedText } from '#source/client/texts/joined-text';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';

export function kinNoteHtml(firstId: string, secondId: string): string | null {
  const ancestry = coupleIds(firstId).includes(secondId) ? commonAncestry(firstId, secondId) : null;
  if (ancestry == null) {
    return null;
  }
  const areCousins = Math.min(ancestry.firstDepth, ancestry.secondDepth) > 1;
  const title = areCousins ? kinCoupleTexts.coupleOfCousins : kinCoupleTexts.coupleOfRelatives;
  const ancestors = listedText(ancestry.ancestorIds.map((id) => personOf(id).name));
  const text = `${kinCoupleTexts.sentenceAlone(kinState(firstId, secondId, ancestry))} ${ancestors}.`;
  return `<div class="kin-note-space"><div class="kin-note"><b class="kin-note-title"><svg class="kin-note-sign" viewBox="0 0 24 10" aria-hidden="true"><path d="M0 2.5h24M0 7.5h24"/></svg>${title}</b><p>${escapedHtml(text)}</p>${licenseHtml(firstId, secondId)}</div></div>`;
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
