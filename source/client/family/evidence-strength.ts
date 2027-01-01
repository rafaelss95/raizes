import type { Person } from '#source/client/family/family-types';
import { Evidence, Proof } from '#source/client/family/family-types';
import { LinkLevel, parentageLevel } from '#source/client/family/link-level';

export enum EvidenceStrength {
  MEDIUM = 'medium',
  STRONG = 'strong',
  WEAK = 'weak',
}

export function parentageStrength(person: Person): EvidenceStrength | null {
  const evidence = evidenceOf(person);
  return evidence == null || parentageLevel(person.id) !== LinkLevel.PROBABLE
    ? null
    : strengthOf(evidence);
}

export function strengthOf(evidence: Evidence): EvidenceStrength {
  switch (evidence) {
    case Evidence.BOOK:
      return EvidenceStrength.WEAK;
    case Evidence.COPY:
      return EvidenceStrength.STRONG;
    case Evidence.NAME:
      return EvidenceStrength.WEAK;
    case Evidence.PAPERS:
      return EvidenceStrength.MEDIUM;
  }
}

function evidenceOf({ parentageEvidence, parentageProof, proof }: Person): Evidence | null {
  return parentageEvidence ?? usualEvidence(parentageProof ?? proof);
}

function usualEvidence(proof: Proof): Evidence | null {
  switch (proof) {
    case Proof.BOOK:
      return Evidence.BOOK;
    case Proof.CERTIFICATE:
    case Proof.DOCUMENT:
    case Proof.FAMILY:
      return null;
    case Proof.INDEXED:
      return Evidence.COPY;
    case Proof.ORIGINAL:
    case Proof.PROBABLE:
      return null;
  }
}
