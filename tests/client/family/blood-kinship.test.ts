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
  ['line-32', 'Tetravô (4º)'],
  ['line-64', 'Pentavô (5º)'],
])('names the ancestor %s', (id, label) => {
  expect(bloodKinship('line-1', id)).toBe(label);
});

test.each([
  ['first-child', 'Hexavô (6º)'],
  ['grandchild', 'Heptavô (7º)'],
  ['great-grandchild', 'Octavô (8º)'],
  ['third-below', 'Eneavô (9º)'],
  ['fourth-below', 'Decavô (10º)'],
  ['fifth-below', 'Undecavô (11º)'],
])('names a distant ancestor of %s', (id, label) => {
  expect(bloodKinship(id, 'line-64')).toBe(label);
});

test('keeps the number beside the name of a distant relative', () => {
  expect(bloodKinship('sixth-below', 'line-64')).toBe('Duodecavô (12º)');
  expect(bloodKinship('sixth-below', 'line-65')).toBe('Duodecavó (12ª)');
  expect(bloodKinship('line-64', 'sixth-below')).toBe('Duodecaneta (12ª)');
  expect(bloodKinship('line-64', 'fourth-below')).toBe('Decaneta (10ª)');
});

test.each([
  ['first-child', 'Filha'],
  ['grandchild', 'Neto'],
  ['fourth-below', 'Tetraneta (4ª)'],
  ['fifth-below', 'Pentaneta (5ª)'],
  ['sixth-below', 'Hexaneta (6ª)'],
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
  ['second-cousin', 'Prima de 3º grau'],
  ['cousin-of-father', 'Prima de 2º grau'],
  ['cousin-child', 'Primo de 2º grau'],
  ['cousin-grandchild', 'Prima de 3º grau'],
  ['cousin-descendant', 'Primo de 4º grau'],
])('names the cousin %s with one more degree for each generation', (id, label) => {
  expect(bloodKinship('line-1', id)).toBe(label);
});

test('tells the kind of the relation', () => {
  expect(bloodRelation('line-1', 'line-3')?.kind).toBe(BloodKind.PARENT);
  expect(bloodRelation('line-1', 'first-child')?.kind).toBe(BloodKind.CHILD);
  expect(bloodRelation('line-1', 'brother')?.kind).toBe(BloodKind.SIBLING);
  expect(bloodRelation('line-1', 'cousin')?.kind).toBe(BloodKind.OTHER);
  expect(bloodRelation('line-1', 'spouse')).toBeNull();
});
