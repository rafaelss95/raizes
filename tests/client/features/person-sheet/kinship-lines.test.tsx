import { screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { Reach, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { ancestorLevels } from '#source/client/family/ancestor-numbers';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { lineWith, showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithUnevenLines } from '#tests/support/shared-ancestors';

const GRANDPARENT_LEVEL = 2;
const PARENTS_NOTE = 'Os pais dele são prováveis. O livro <1> cita os dois. Falta o batismo.';
const probable = { parentageProof: Proof.PROBABLE };
const proven = { proof: Proof.ORIGINAL };

function kinshipOf(id: string): string | undefined {
  showSheet(id);
  return lineWith(confidenceTexts.heading);
}

function weakIds(isFolded = false): ReadonlyArray<string | undefined> {
  const folded = new Set(
    screen
      .queryAllByTestId('more-fold')
      .flatMap((fold) => within(fold).getAllByTestId('noted-chip')),
  );
  return screen
    .queryAllByTestId('noted-chip')
    .flatMap((chip) => (folded.has(chip) === isFolded ? [chip.dataset.goTo] : []));
}

beforeEach(() => {
  setViewer('child');
  viewState.rootId = 'child';
});

test('tells the kinship with its level and no link when the whole way is sure', () => {
  setFamily(familyWith({ child: proven, father: proven }));
  expect(kinshipOf('grandfather')).toBe(
    `${confidenceTexts.heading}|Seu avôConfirmado por documento`,
  );
});

test('lists the probable links on the way, with the reason', () => {
  setFamily(familyWith({ child: proven, father: { ...probable, notes: [PARENTS_NOTE] } }));
  const text = kinshipOf('grandfather');
  expect(text).toContain(confidenceTexts.weakWay);
  expect(text).toContain('Beto Lago, filho de Gil Lago FilhoProvável: o livro <1> cita os dois.');
  expect(weakIds()).toStrictEqual(['father']);
});

test('folds the links of a long way after the first two', () => {
  const family = familyWith({
    child: probable,
    father: probable,
    grandfather: { ...probable, father: 'elder' },
  });
  setFamily(sampleFamily);
  const elder = { ...personOf('grandfather'), id: 'elder' };
  setFamily({ ...family, people: [...family.people, elder] });
  expect(kinshipOf('elder')).toContain(panelCopy.seeMore(1));
  expect(new Set(weakIds())).toStrictEqual(new Set(['child', 'father']));
  expect(weakIds(true)).toStrictEqual(['grandfather']);
});

test('leaves to the line of the parents the doubt about the own parents', () => {
  setFamily(familyWith({ aunt: {}, child: proven, father: proven, half: probable }));
  expect(kinshipOf('half')).toMatch(/Provável$/u);
  expect(weakIds()).toStrictEqual([]);
});

test('follows the way of the partner of who came by marriage', () => {
  const changes = { ...probable, notes: [PARENTS_NOTE] };
  setFamily(familyWith({ child: changes, father: proven }));
  kinshipOf('stepmother');
  expect(weakIds()).toStrictEqual(['child']);
});

test('names the person at the base of the tree without a known viewer', () => {
  setViewer(null);
  setFamily(familyWith({ child: probable }));
  expect(kinshipOf('mother')).toContain('Mãe de Ana Clara');
});

test('has no line for the visitor', () => {
  setFamily(familyWith({}));
  expect(kinshipOf('child')).toBeUndefined();
});

test('counts for a guest only the links between who has died', () => {
  setViewer(null);
  const died = { ...probable, isDeceased: true };
  const family = familyWith({ child: probable, father: died, grandfather: { isDeceased: true } });
  setFamily({ ...family, isGuest: true });
  kinshipOf('grandfather');
  expect(weakIds()).toStrictEqual(['father']);
  expect(kinshipOf('mother')).toBeUndefined();
});

test('tells the other degrees of who is an ancestor by lines of different lengths', () => {
  vi.stubGlobal('innerHeight', GRANDPARENT_LEVEL);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(familyWithUnevenLines());
  const levels = ancestorLevels('child', 'elder');
  expect(levels).toStrictEqual([GRANDPARENT_LEVEL, GRANDPARENT_LEVEL + 1]);
  const { placedPeople } = canopyLayout('child', Reach.COMPLETE, []);
  const placed = placedPeople.find(({ id }) => id === 'elder');
  expect(placed?.level).toBe(levels.at(-1));
  expect(kinshipOf('elder')).toContain(confidenceTexts.otherDegrees('bisavô/bisavó', 1));
  expect(kinshipOf('father')).not.toContain('por outro');
});

test('lists two other degrees together', () =>
  expect(confidenceTexts.otherDegrees('bisavô e trisavô', GRANDPARENT_LEVEL)).toContain(
    'por outros caminhos',
  ));
