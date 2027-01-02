import type { Godparent, Person } from '#source/client/family/family-types';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { Option } from '#source/client/tree-changes/edit-fields';
import type { FormProblem } from '#source/client/tree-changes/form-answer';
import { family } from '#source/client/family/family-store';
import { godparentName } from '#source/client/family/godparents';
import { comparePeople } from '#source/client/family/people-list';
import { textIn } from '#source/client/forms/written-form';
import { elementOf } from '#source/client/page/dom';
import { godparentTexts } from '#source/client/texts/godparent-texts';
import { detailsHtml, inputHtml, selectHtml } from '#source/client/tree-changes/edit-fields';

const FIELD = 'edit-godparent';
const NAME_SEPARATOR = ', ';
const OUTSIDE_TREE = 'outside-tree';
const USUAL_COUNT = 2;

export function godparentFieldsHtml(person: Person): string {
  const { godparents = [] } = person;
  const people = family()
    .people.filter(({ id }) => id !== person.id)
    .toSorted(comparePeople)
    .map(({ id, name }): Option => [id, name]);
  const slots = slotNames(person).map((name, index) =>
    slotHtml({ godparent: godparents[index] ?? null, index, name, people }),
  );
  const shown = godparents.map((godparent) => godparentName(godparent)).join(NAME_SEPARATOR);
  return detailsHtml({
    fieldsHtml: `<p class="hint">${godparentTexts.hint}</p>${slots.join('')}`,
    heading: godparentTexts.godparents,
    isOpen: false,
    shown,
  });
}

export function isGodparentField(name: string): boolean {
  return name.startsWith(FIELD);
}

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

export function showGodparentFields(): void {
  const form = elementOf('edit-form', HTMLFormElement);
  for (const field of form.querySelectorAll<HTMLElement>('[data-godparent]')) {
    const { godparent = '' } = field.dataset;
    field.hidden = elementOf(godparent, HTMLSelectElement).value !== OUTSIDE_TREE;
  }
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

function slotHtml({ godparent, index, name, people }: Slot): string {
  const chosen = godparent == null ? '' : (godparent.personId ?? OUTSIDE_TREE);
  const select = selectHtml({
    chosen,
    label: godparentTexts.slot(index + 1),
    name,
    options: [['', godparentTexts.nobody], [OUTSIDE_TREE, godparentTexts.outsideTree], ...people],
  });
  const input = inputHtml({
    label: godparentTexts.name,
    name: `${name}-name`,
    value: godparent?.name ?? '',
  });
  return `${select}<div data-godparent="${name}">${input}</div>`;
}

function slotNames({ godparents = [] }: Person): ReadonlyArray<string> {
  const count = Math.max(USUAL_COUNT, godparents.length);
  return Array.from({ length: count }, (_slot, index) => `${FIELD}-${String(index + 1)}`);
}

type GodparentsAnswer = {
  godparents: ReadonlyArray<Godparent> | null;
  problem: FormProblem | null;
};

type Slot = {
  godparent: Godparent | null;
  index: number;
  name: string;
  people: ReadonlyArray<Option>;
};

type SlotAnswer = { godparent: Godparent | null; missingField: string | null };
