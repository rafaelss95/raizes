import { beforeEach, expect, test } from 'vitest';
import { BloodKind, bloodKinship, bloodRelation } from '#source/client/family/blood-kinship';
import { setFamily } from '#source/client/family/family-store';
import { wideFamily } from '#tests/support/wide-family';

beforeEach(() => {
  setFamily(wideFamily);
});

test.each([
  ['line-2', 'Pai'],
  ['line-9', 'Bisavó'],
  ['line-32', 'Tetravô'],
  ['line-64', 'Ascendente de 6ª geração'],
])('names the ancestor %s', (id, label) => {
  expect(bloodKinship('line-1', id)).toBe(label);
});

test.each([
  ['first-child', 'Filha'],
  ['grandchild', 'Neto'],
  ['fourth-below', 'Tetraneta'],
  ['fifth-below', 'Descendente de 6ª geração'],
])('names the descendant %s', (id, label) => {
  expect(bloodKinship('line-1', id)).toBe(label);
});

test.each([
  ['aunt', 'Tia'],
  ['great-aunt', 'Tia-avó'],
  ['old-uncle', 'Tio-bisavô'],
  ['oldest-aunt', 'Tia de 4º grau'],
  ['nephew', 'Sobrinho'],
  ['grandniece', 'Sobrinha-neta'],
  ['far-niece', 'Sobrinha de 3º grau'],
])('names %s by how many generations apart they are', (id, label) => {
  expect(bloodKinship('line-1', id)).toBe(label);
});

test.each([
  ['cousin', 'Primo'],
  ['second-cousin', 'Prima de segundo grau'],
  ['cousin-of-father', 'Prima do pai'],
  ['cousin-child', 'Filho do primo'],
  ['cousin-grandchild', 'Neta do primo'],
  ['cousin-descendant', 'Descendente do primo'],
])('names the cousin %s through who is between them', (id, label) => {
  expect(bloodKinship('line-1', id)).toBe(label);
});

test('tells the kind of the relation', () => {
  expect(bloodRelation('line-1', 'line-3')?.kind).toBe(BloodKind.PARENT);
  expect(bloodRelation('line-1', 'first-child')?.kind).toBe(BloodKind.CHILD);
  expect(bloodRelation('line-1', 'brother')?.kind).toBe(BloodKind.SIBLING);
  expect(bloodRelation('line-1', 'cousin')?.kind).toBe(BloodKind.OTHER);
  expect(bloodRelation('line-1', 'spouse')).toBeNull();
});
