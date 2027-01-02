import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import type { PrintSheet } from '#source/client/scenes/print-tree/print-types';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { ancestorDepths } from '#source/client/family/relatives';
import { suggestedPaper } from '#source/client/scenes/print-tree/print-paper';
import { printSheets } from '#source/client/scenes/print-tree/print-sheets';
import { PrintModel } from '#source/client/scenes/print-tree/print-types';
import { FakePage } from '#tests/client/scenes/fakes/fake-brand-page';
import { familyWith } from '#tests/support/linked-family';
import { formerSpouseOf, spouseOf } from '#tests/support/relationships';
import { familyWithPerson, sceneFamily } from '#tests/support/scene-family';
import {
  familyAcrossUnions,
  familyOfCousins,
  familyWithDistantHalfSibling,
  familyWithMarriedCollaterals,
  familyWithMarriedCousins,
  familyWithRelatedHalfSibling,
  familyWithUnevenLines,
} from '#tests/support/shared-ancestors';
import { wideFamily } from '#tests/support/wide-family';

const CERTAIN_INK = '#2e9150';
const models = Object.values(PrintModel);
const families = [
  { family: sceneFamily, name: 'a small family' },
  { family: familyOfCousins(), name: 'cousins' },
  { family: familyWithDistantHalfSibling(), name: 'a distant half sibling' },
  { family: familyWithMarriedCollaterals(), name: 'married collaterals' },
  { family: familyWithMarriedCousins(), name: 'married cousins' },
  { family: familyWithRelatedHalfSibling(), name: 'a related half sibling' },
  { family: familyWithUnevenLines(), name: 'uneven lines' },
  { family: familyAcrossUnions(), name: 'parents across unions' },
];

function drawn(model: PrintModel, family: Family, rootId = family.startPersonId): PrintSheet {
  setFamily(family);
  const sheet = printSheets(model, rootId).get(suggestedPaper(model));
  expect.assert(sheet != null);
  return sheet;
}

function ringCount({ shapes }: PrintSheet): number {
  return shapes.filter(({ stroke }) => stroke === CERTAIN_INK).length;
}

function dashCount({ shapes }: PrintSheet): number {
  return shapes.filter(({ dash }) => dash != null).length;
}

function marriedBy(marriageProof: Proof): PrintSheet {
  const told = { marriageProof };
  return drawn(PrintModel.FAMILY, familyWith({ grandfather: told, grandmother: told }));
}

beforeEach(() => {
  vi.stubGlobal('document', new FakePage());
});

test.each(families)('draws $name in the three models', ({ family }) => {
  const sheets = models.map((model) => drawn(model, family));
  for (const { personCount, shapes, smallestText } of sheets) {
    expect(shapes.map(({ path }) => path).join(' ')).not.toMatch(/NaN|Infinity|undefined/u);
    expect(personCount).toBeGreaterThan(0);
    expect(smallestText).toBeGreaterThan(0);
  }
});

test.each(families)('shows everyone of $name in the whole family', ({ family }) =>
  expect(drawn(PrintModel.FAMILY, family).personCount).toBe(family.people.length),
);

test('draws a family of many people and generations', () => {
  const sheet = drawn(PrintModel.RINGS, wideFamily, 'line-1');
  expect(sheet.personCount).toBeGreaterThan(wideFamily.people.length / 2);
  expect(drawn(PrintModel.CANOPY, wideFamily, 'line-1').personCount).toBeLessThan(
    sheet.personCount,
  );
});

test.each(models)('draws the same %s every time', (model) =>
  expect(drawn(model, sceneFamily)).toStrictEqual(drawn(model, sceneFamily)),
);

test.each(models)('draws a dashed line where a parent is probable in %s', (model) => {
  const probable = familyWithPerson(sceneFamily.startPersonId, { parentageProof: Proof.BOOK });
  const firm = familyWithPerson(sceneFamily.startPersonId, { parentageProof: Proof.CERTIFICATE });
  expect(dashCount(drawn(model, probable))).toBeGreaterThan(dashCount(drawn(model, firm)));
});

test('gives the separated the rings of the married, with a word', () => {
  const [one, other] = ['grandfather', 'grandmother'];
  const related = (relationships: Person['relationships']): PrintSheet =>
    drawn(
      PrintModel.FAMILY,
      familyWith({ [one]: { relationships }, [other]: { relationships: [] } }),
    );
  const married = related([spouseOf(other)]);
  const separated = related([formerSpouseOf(other)]);
  expect(ringCount(separated)).toBe(ringCount(married));
  expect(separated.shapes).toHaveLength(married.shapes.length + 1);
});

test('colors the rings by how certain the marriage is', () => {
  const certain = marriedBy(Proof.ORIGINAL);
  const probable = marriedBy(Proof.BOOK);
  expect(ringCount(certain)).toBeGreaterThan(ringCount(probable));
});

test('starts from someone without parents', () => {
  const people = sceneFamily.people.filter(({ id }) => id === 'companion');
  const alone = { ...sceneFamily, people, startPersonId: 'companion' };
  const sheets = models.map((model) => drawn(model, alone));
  expect(sheets.map(({ personCount }) => personCount)).toStrictEqual([1, 1, 1]);
});

test.each(families)('counts each person of $name once in the rings', ({ family }) =>
  expect(drawn(PrintModel.RINGS, family).personCount).toBe(
    ancestorDepths(family.startPersonId).size,
  ),
);
