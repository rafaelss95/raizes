import { beforeEach, expect, test, vi } from 'vitest';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { personOf, setFamily } from '#source/client/family/family-store';
import { godchildrenOf } from '#source/client/family/godparents';
import { godparentTexts, godparentWithRemark } from '#source/client/texts/godparent-texts';
import { lineWith, showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { buttonNamed } from '#tests/client/windows/served-screen';
import { familyWith } from '#tests/support/linked-family';

const outsider = { name: 'Rui <Porto>', note: 'Neighbor.' };
const { couple, godchildren, godparents: heading, probable } = godparentTexts;

beforeEach(() => {
  viewState.rootId = 'child';
  setFamily(
    familyWith({
      aunt: { godchildren: [{ name: 'Nico' }] },
      child: { godparents: [{ isProbable: true, personId: 'aunt' }, outsider] },
    }),
  );
});

test('opens a godparent of the tree, and the baptisms of the others', () => {
  const openGodparent = vi.fn<(name: string, childId: string) => void>();
  const openPerson = vi.fn<(id: string) => void>();
  registerPageActions({ openGodparent, openPerson });
  showSheet('child');
  expect(lineWith(heading)).toBe(`${heading}|Eva do Bosque${probable}.Rui <Porto>Neighbor.`);
  buttonNamed('Eva do Bosque').click();
  expect(openPerson).toHaveBeenCalledExactlyOnceWith('aunt');
  buttonNamed('Rui <Porto>').click();
  expect(openGodparent).toHaveBeenCalledExactlyOnceWith('Rui <Porto>', 'child');
});

test('writes one line under two godparents who are a couple', () => {
  const godparents = [{ name: 'Rui' }, { name: 'Ana', spouse: 'Rui' }];
  showSheet({ ...personOf('child'), godparents });
  expect(lineWith(heading)).toBe(`${heading}|RuiAna${couple}`);
});

test('lists the godchildren of the tree before the others', () => {
  expect(godchildrenOf(personOf('aunt'))).toStrictEqual([
    { isProbable: true, personId: 'child' },
    { name: 'Nico' },
  ]);
  showSheet('aunt');
  expect(lineWith(godchildren)).toMatch(/Ana Clara.*Nico$/u);
});

test('writes nothing for someone with neither', () => {
  showSheet('father');
  expect(lineWith(heading)).toBeUndefined();
  expect(lineWith(godchildren)).toBeUndefined();
});

test('writes the remark between parentheses in a running text', () => {
  expect(godparentWithRemark('Rui', outsider)).toBe('Rui (Neighbor)');
  expect(godparentWithRemark('Rui', { name: 'Rui' })).toBe('Rui');
});
