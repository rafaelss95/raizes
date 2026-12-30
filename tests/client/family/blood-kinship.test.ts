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
  ['line-64', 'Pentavô'],
])('names the ancestor %s', (id, label) => {
  expect(bloodKinship('line-1', id)).toBe(label);
});

test.each([
  ['first-child', 'Hexavô'],
  ['grandchild', 'Heptavô'],
])('names a distant ancestor of %s', (id, label) => {
  expect(bloodKinship(id, 'line-64')).toBe(label);
});

test('names a relative beyond the known words by the generation', () => {
  expect(bloodKinship('sixth-below', 'line-64')).toBe('Ascendente de 13ª geração');
  expect(bloodKinship('line-64', 'sixth-below')).toBe('Descendente de 13ª geração');
});

test.each([
  ['first-child', 'Filha'],
  ['grandchild', 'Neto'],
  ['fourth-below', 'Tetraneta'],
  ['fifth-below', 'Pentaneta'],
  ['sixth-below', 'Hexaneta'],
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
