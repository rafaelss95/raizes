import { beforeEach, expect, test } from 'vitest';
import { windowsIn } from '#source/client/app/window-address';
import { setFamily } from '#source/client/family/family-store';
import { sceneFamily } from '#tests/support/scene-family';

function openIn(search: string): ReadonlyArray<string> {
  return [...windowsIn(new URLSearchParams(search))].map(([name, value]) => `${name}:${value}`);
}

beforeEach(() => setFamily(sceneFamily));

test.each([
  ['?about', 'about:'],
  ['?about=sites', 'about:sites'],
  ['?archive', 'archive:'],
  ['?documents', 'archive:'],
  ['?documents&sources', 'archive:'],
  ['?sources', 'archive:'],
  ['?hypotheses', 'questions:'],
  ['?mysteries=gil', 'questions:gil'],
  ['?godparent=rui-sousa', 'godparent:rui-sousa'],
  ['?origins=brasil,pernambuco', 'origins:brasil,pernambuco'],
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
  ['?stories', 'stories:'],
  ['?stories=branches', 'stories:branches'],
  ['?stories=lago', 'stories:lago'],
  ['?stories=discoveries', 'stories:discoveries'],
  ['?stories=discoveries,cases', 'stories:discoveries,cases'],
  ['?discoveries', 'stories:discoveries'],
  ['?discoveries=cases', 'stories:discoveries,cases'],
  ['?compare', 'compare:'],
  ['?book=documents', 'book:documents'],
  ['?book=people', 'book:people'],
  ['?compare=book', 'compare:book'],
  ['?dossier=aunt', 'dossier:aunt'],
  ['?report=descendants', 'report:descendants'],
  ['?report=descendants,father,mother', 'report:descendants,father,mother'],
  ['?report=family-sheet,father,none', 'report:family-sheet,father,none'],
  ['?kinship', 'kinship:'],
  ['?kinship=child', 'kinship:child'],
  ['?kinship=child,aunt', 'kinship:child,aunt'],
  ['?dates=&dates=x', 'dates:'],
  ['?people', 'people:'],
  ['?people=lago,living', 'people:lago,living'],
  ['?photo=aunt', 'photo:aunt'],
])('reads the window of %s', (search, opened) => expect(openIn(search)).toStrictEqual([opened]));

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
  '?suggestions',
])('opens nothing of the family for a guest in %s', (search) => {
  setFamily({ ...sceneFamily, isGuest: true });
  expect(openIn(search)).toStrictEqual([]);
});

test.each([
  '?about=nowhere',
  '?timeline=open',
  '?access=stranger',
  '?people=stranger',
  '?photo',
  '?photo=stranger',
  '?document',
  '?document=stranger',
  '?hypothesis=stranger',
  '?levels=80',
  '?origins=b%20a',
  '?progress=far',
  '?questions=<b>north</b>',
  '?suggestion=stranger',
  '?suggestion=%E0%A4%A',
  '?stories=stranger',
  '?stories=discoveries,stranger',
  '?discoveries=stranger',
  '?book=tree',
  '?compare=book,book',
  '?compare=book,stranger',
  '?dossier=stranger',
  '?report',
  '?report=stranger',
  '?report=descendants,stranger',
  '?report=descendants,father,mother,child',
  '?kinship=stranger',
  '?kinship=child,stranger',
  '?kinship=child,child',
  '?kinship=child,aunt,father',
  '?kinship=child,',
  '?dialog=documents',
  '?Documents',
  '?=documents',
])('opens nothing for %s', (search) => expect(openIn(search)).toStrictEqual([]));
