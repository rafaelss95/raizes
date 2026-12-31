import { Proof } from '#source/client/family/family-types';

export function proofColor(proof: Proof): string {
  switch (proof) {
    case Proof.BOOK:
      return 'var(--text-faint)';
    case Proof.CERTIFICATE:
      return 'var(--success)';
    case Proof.DOCUMENT:
    case Proof.FAMILY:
      return 'var(--text-faint)';
    case Proof.INDEXED:
      return 'var(--warning)';
    case Proof.ORIGINAL:
      return 'var(--success)';
    case Proof.PROBABLE:
      return 'var(--warning)';
  }
}
