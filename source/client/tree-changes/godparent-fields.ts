import type { Godparent, Person } from '#source/client/family/family-types';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { FormProblem } from '#source/client/tree-changes/form-answer';
import { textIn } from '#source/client/forms/written-form';
import { godparentTexts } from '#source/client/texts/godparent-texts';

const FIELD = 'edit-godparent';
export const OUTSIDE_TREE = 'outside-tree';
const USUAL_COUNT = 2;

export function readGodparents(form: WrittenForm, person: Person): GodparentsAnswer {
  const { godparents: known = [] } = person;
  const slots = slotNames(person).map((name, index) => readSlot(form, name, known[index] ?? null));
  const field = slots.find((slot) => slot.missingField != null)?.missingField;
  const godparents = slots.flatMap(({ godparent }) => godparent ?? []);
  const isSame = JSON.stringify(godparents) === JSON.stringify(known);
  return {
    godparents: isSame ? null : godparents,
    problem: field == null ? null : { change: null, field, problem: godparentTexts.nameMissing },
  };
}

function readSlot(form: WrittenForm, name: string, known: Godparent | null): SlotAnswer {
  const value = textIn(form, name);
  if (value.length === 0) {
    return { godparent: null, missingField: null };
  }
  if (value !== OUTSIDE_TREE) {
    const isKept = known?.personId === value;
    return { godparent: isKept ? known : { personId: value }, missingField: null };
  }
  const nameField = `${name}-name`;
  const written = textIn(form, nameField);
  if (written.length === 0) {
    return { godparent: null, missingField: nameField };
  }
  const isKept = known?.name === written;
  return { godparent: isKept ? known : { name: written }, missingField: null };
}

export function slotNames({ godparents = [] }: Person): ReadonlyArray<string> {
  const count = Math.max(USUAL_COUNT, godparents.length);
  return Array.from({ length: count }, (_slot, index) => `${FIELD}-${String(index + 1)}`);
}

type GodparentsAnswer = {
  godparents: ReadonlyArray<Godparent> | null;
  problem: FormProblem | null;
};

type SlotAnswer = { godparent: Godparent | null; missingField: string | null };
