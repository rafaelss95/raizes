import type { SelectOption } from '#source/client/design-system/select-types';
import type { Sex } from '#source/client/family/family-types';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { FactField } from '#source/client/tree-changes/change-types';
import type { WrittenFact } from '#source/client/tree-changes/written-facts';
import { Proof } from '#source/client/family/family-types';
import { textIn } from '#source/client/forms/written-form';
import { proofNames, treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { proofOrNull, sexOrNull } from '#source/client/tree-changes/read-change';

const NOTE_BREAK_PATTERN = /\n\s*\n/u;
const offeredProofs = [
  Proof.FAMILY,
  Proof.CERTIFICATE,
  Proof.ORIGINAL,
  Proof.DOCUMENT,
  Proof.PROBABLE,
  Proof.BOOK,
];
export const untoldOption = { text: treeChangesTexts.untold, value: '' };

export function proofOptions(
  chosen: Proof | null,
  names: ProofNames = proofNames,
): ReadonlyArray<SelectOption> {
  const usual = offeredProofs.filter((proof) => proof in names);
  const offered = [...new Set([...usual, chosen ?? Proof.FAMILY])];
  const options = offered.map((proof) => ({
    text: names[proof] ?? proofNames[proof],
    value: proof as string,
  }));
  return chosen == null ? [untoldOption, ...options] : options;
}

export function readNotes(form: WrittenForm): ReadonlyArray<string> {
  return textIn(form, 'edit-notes')
    .split(NOTE_BREAK_PATTERN)
    .flatMap((note) => note.trim() || []);
}

export function readProof(form: WrittenForm, name: string): Proof | null {
  return proofOrNull(textIn(form, name));
}

export function readSex(form: WrittenForm): Sex | null {
  return sexOrNull(textIn(form, 'edit-sex'));
}

export function readWrittenFact(form: WrittenForm, field: FactField): WrittenFact {
  const name = `edit-${field}`;
  return {
    date: textIn(form, `${name}-date`),
    details: textIn(form, `${name}-details`),
    place: textIn(form, `${name}-place`),
    proof: readProof(form, `${name}-proof`),
    source: textIn(form, `${name}-source`),
  };
}

type ProofNames = Readonly<Partial<Record<Proof, string>>>;
