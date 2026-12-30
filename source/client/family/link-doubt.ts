import type { Person } from '#source/client/family/family-types';
import type { Doubt } from '#source/client/texts/confidence-texts';
import { Proof } from '#source/client/family/family-types';
import { LinkLevel, parentageLevel } from '#source/client/family/link-level';
import { confidenceTexts } from '#source/client/texts/confidence-texts';

export function linkDoubt(person: Person): Doubt | null {
  const isProbable = parentageLevel(person.id) === LinkLevel.PROBABLE;
  return isProbable ? toldDoubt(person) : null;
}

export function parentsNote({ notes }: Person): string | null {
  return notes.find((note) => confidenceTexts.isAboutParents(note)) ?? null;
}

export function siblingNote({ notes, siblingProof }: Person): string | null {
  return siblingProof == null
    ? null
    : (notes.find((note) => confidenceTexts.isAboutSiblings(note)) ?? null);
}

function toldDoubt(person: Person): Doubt {
  const note = parentsNote(person);
  const { parentageProof, proof } = person;
  return note == null ? usualDoubt(parentageProof ?? proof) : confidenceTexts.doubtIn(note);
}

function usualDoubt(proof: Proof): Doubt {
  switch (proof) {
    case Proof.BOOK:
      return confidenceTexts.bookDoubt;
    case Proof.CERTIFICATE:
    case Proof.DOCUMENT:
    case Proof.FAMILY:
      return confidenceTexts.unexplainedDoubt;
    case Proof.INDEXED:
      return confidenceTexts.indexedDoubt;
    case Proof.ORIGINAL:
    case Proof.PROBABLE:
      return confidenceTexts.unexplainedDoubt;
  }
}
