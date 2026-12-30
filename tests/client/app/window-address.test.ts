import { beforeEach, expect, test } from 'vitest';
import { windowsIn } from '#source/client/app/window-address';
import { setFamily } from '#source/client/family/family-store';
import { sceneFamily } from '#tests/support/scene-family';

function openIn(search: string): ReadonlyArray<string> {
  return [...windowsIn(new URLSearchParams(search))].map(([name, value]) => `${name}:${value}`);
}

beforeEach(() => {
  setFamily(sceneFamily);
});

test.each([
  ['?documents', 'sources:'],
  ['?documents&sources', 'sources:'],
  ['?hypotheses', 'mysteries:'],
  ['?mysteries=gil', 'mysteries:gil'],
  ['?research=north-side', 'mysteries:north-side'],
  ['?suggestion', 'suggestion:'],
  ['?suggestion=aunt', 'suggestion:aunt'],
  ['?tree-3d=aunt', 'tree-3d:aunt'],
  ['?kinship', 'kinship:'],
  ['?kinship=child', 'kinship:child'],
  ['?kinship=child,aunt', 'kinship:child,aunt'],
  ['?dates=&dates=x', 'dates:'],
])('reads the window of %s', (search, opened) => {
  expect(openIn(search)).toStrictEqual([opened]);
});

test.each([
  '?access',
  '?suggestion',
  '?book',
  '?edit',
  '?edit=aunt',
  '?export',
  '?history',
  '?hypothesis',
  '?notifications',
  '?suggestions',
])('opens nothing of the family for a guest in %s', (search) => {
  setFamily({ ...sceneFamily, isGuest: true });
  expect(openIn(search)).toStrictEqual([]);
});

test.each([
  '?timeline=open',
  '?document',
  '?document=stranger',
  '?hypothesis=stranger',
  '?mysteries=<b>north</b>',
  '?suggestion=stranger',
  '?suggestion=%E0%A4%A',
  '?tree-3d=<b>aunt</b>',
  '?kinship=stranger',
  '?kinship=child,stranger',
  '?kinship=child,child',
  '?kinship=child,aunt,father',
  '?kinship=child,',
  '?dialog=documents',
  '?Documents',
  '?=documents',
])('opens nothing for %s', (search) => {
  expect(openIn(search)).toStrictEqual([]);
});
