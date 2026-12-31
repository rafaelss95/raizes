import type { Person } from '#source/client/family/family-types';
import { Proof } from '#source/client/family/family-types';
import { proofColor } from '#source/client/family/proof-color';
import { escapedHtml } from '#source/client/page/dom';
import { treeCopy } from '#source/client/texts/tree-texts';

export function cardDotHtml(person: Person): string {
  const { birth, birthProof, death, deathProof, proof, shortBirth, shortDeath = '' } = person;
  const isByFamily = [
    shortBirth.length > 0 && isDateToldByFamily(person, birth, birthProof),
    shortDeath.length > 0 && isDateToldByFamily(person, death, deathProof),
  ].includes(true);
  const isRead = proof === Proof.CERTIFICATE || proof === Proof.ORIGINAL;
  return isRead && isByFamily
    ? `<span class="fact-dot mixed" data-part="fact-dot" title="${treeCopy.mixedProof}"></span>`
    : `<span class="fact-dot" data-part="fact-dot" title="${escapedHtml(proofTitle(proof))}" style="background:${proofColor(proof)}"></span>`;
}

function isDateToldByFamily({ proof }: Person, text = '', dateProof?: Proof): boolean {
  return dateProof == null
    ? proof === Proof.FAMILY || treeCopy.isToldByFamily(text)
    : dateProof === Proof.FAMILY;
}

function proofTitle(proof: Proof): string {
  switch (proof) {
    case Proof.BOOK:
      return treeCopy.proofBook;
    case Proof.CERTIFICATE:
      return treeCopy.proofCertificate;
    case Proof.DOCUMENT:
    case Proof.FAMILY:
      return treeCopy.proofFamily;
    case Proof.INDEXED:
      return treeCopy.proofIndexed;
    case Proof.ORIGINAL:
      return treeCopy.proofOriginal;
    case Proof.PROBABLE:
      return treeCopy.proofProbable;
  }
}
