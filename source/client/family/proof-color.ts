import { Proof } from '#source/client/family/family-types';
import { cssVariable } from '#source/client/page/dom';

export function proofColor(proof: Proof): string {
  switch (proof) {
    case Proof.BOOK:
      return cssVariable('--text-faint');
    case Proof.CERTIFICATE:
      return cssVariable('--success');
    case Proof.DOCUMENT:
    case Proof.FAMILY:
      return cssVariable('--text-faint');
    case Proof.INDEXED:
      return cssVariable('--warning');
    case Proof.ORIGINAL:
      return cssVariable('--success');
    case Proof.PROBABLE:
      return cssVariable('--warning');
  }
}
