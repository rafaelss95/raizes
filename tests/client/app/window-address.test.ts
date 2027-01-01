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
  ['?archive', 'archive:'],
  ['?documents', 'archive:'],
  ['?documents&sources', 'archive:'],
  ['?sources', 'archive:'],
  ['?hypotheses', 'questions:'],
  ['?mysteries=gil', 'questions:gil'],
  ['?evidence=strong', 'evidence:strong'],
  ['?progress=7', 'progress:7'],
  ['?questions=gil', 'questions:gil'],
  ['?questions=proof', 'progress:'],
  ['?research=north-side', 'questions:north-side'],
  ['?access', 'access:'],
  ['?backups', 'backups:'],
  ['?access=new', 'access:new'],
  ['?access=000000000001', 'access:000000000001'],
  ['?suggestion', 'suggestion:'],
  ['?suggestion=aunt', 'suggestion:aunt'],
  ['?tree-3d=aunt', 'tree-3d:aunt'],
  ['?compare', 'compare:'],
  ['?compare=book', 'compare:book'],
  ['?dossier=aunt', 'dossier:aunt'],
  ['?kinship', 'kinship:'],
  ['?kinship=child', 'kinship:child'],
  ['?kinship=child,aunt', 'kinship:child,aunt'],
  ['?dates=&dates=x', 'dates:'],
  ['?people', 'people:'],
  ['?people=lago,living', 'people:lago,living'],
  ['?photo=aunt', 'photo:aunt'],
])('reads the window of %s', (search, opened) => {
  expect(openIn(search)).toStrictEqual([opened]);
});

test.each([
  '?access',
  '?suggestion',
  '?backups',
  '?book',
  '?edit',
  '?edit=aunt',
  '?alerts',
  '?export=file',
  '?export=print',
  '?history',
  '?hypothesis',
  '?notifications',
  '?photo=aunt',
  '?suggestions',
])('opens nothing of the family for a guest in %s', (search) => {
  setFamily({ ...sceneFamily, isGuest: true });
  expect(openIn(search)).toStrictEqual([]);
});

test.each([
  '?timeline=open',
  '?access=stranger',
  '?people=stranger',
  '?photo',
  '?photo=stranger',
  '?document',
  '?document=stranger',
  '?hypothesis=stranger',
  '?evidence=80',
  '?progress=far',
  '?questions=<b>north</b>',
  '?suggestion=stranger',
  '?suggestion=%E0%A4%A',
  '?tree-3d=<b>aunt</b>',
  '?compare=book,book',
  '?compare=book,stranger',
  '?dossier=stranger',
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
