import { Proof } from '#source/client/family/family-types';
import { cssVariable } from '#source/client/page/dom';

export function proofColor(proof: Proof): string {
  switch (proof) {
    case Proof.CERTIFICATE:
    case Proof.DOCUMENT:
      return cssVariable('--success');
    case Proof.FAMILY:
      return cssVariable('--text-faint');
    case Proof.INDEXED:
      return cssVariable('--warning');
    case Proof.ORIGINAL:
      return cssVariable('--success');
  }
}
