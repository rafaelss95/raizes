import { beforeEach, expect, test, vi } from 'vitest';
import { Reach, viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { ancestorLevels } from '#source/client/family/ancestor-numbers';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { kinshipLines } from '#source/client/panel/kinship-lines';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';
import { familyWithUnevenLines } from '#tests/support/shared-ancestors';

const GRANDPARENT_LEVEL = 2;
const PARENTS_NOTE = 'Os pais dele são prováveis. O livro <1> cita os dois. Falta o batismo.';
const probable = { parentageProof: Proof.PROBABLE };
const proven = { proof: Proof.ORIGINAL };

function linesOf(id: string): string {
  return kinshipLines(id).join('');
}

beforeEach(() => {
  setViewer('child');
  viewState.rootId = 'child';
});

test('tells the kinship with its level and no link when the whole way is sure', () => {
  setFamily(familyWith({ child: proven, father: proven }));
  const html = linesOf('grandfather');
  expect(html).toContain('>Seu avô</div>');
  expect(html).toContain('>Confirmado por documento</div>');
  expect(html).not.toContain(confidenceTexts.weakWay);
});

test('lists the probable links on the way, with the reason', () => {
  setFamily(familyWith({ child: proven, father: { ...probable, notes: [PARENTS_NOTE] } }));
  const html = linesOf('grandfather');
  expect(html).toContain(confidenceTexts.weakWay);
  expect(html).toContain('data-go-to="father"><span>Beto Lago, filho de Gil Lago Filho</span>');
  expect(html).toContain('>Provável: o livro &lt;1&gt; cita os dois.<');
  expect(html).not.toContain('data-go-to="child"');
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
  const [shown = '', hidden = ''] = linesOf('elder').split(panelCopy.seeMore(1));
  expect(shown).toContain('data-go-to="child"');
  expect(shown).toContain('data-go-to="father"');
  expect(shown).not.toContain('data-go-to="grandfather"');
  expect(hidden).toContain('data-go-to="grandfather"');
});

test('leaves to the line of the parents the doubt about the own parents', () => {
  setFamily(familyWith({ aunt: {}, child: proven, father: proven, half: probable }));
  expect(linesOf('half')).toContain('>Provável</div>');
  expect(linesOf('half')).not.toContain('data-go-to="half"');
});

test('follows the way of the partner of who came by marriage', () => {
  const changes = { ...probable, notes: [PARENTS_NOTE] };
  setFamily(familyWith({ child: changes, father: proven }));
  expect(linesOf('stepmother')).toContain('data-go-to="child"');
});

test('names the person at the base of the tree without a known viewer', () => {
  setViewer(null);
  setFamily(familyWith({ child: probable }));
  expect(linesOf('mother')).toContain('>Mãe de Ana Clara</div>');
});

test('has no line for the visitor', () => {
  setFamily(familyWith({}));
  expect(kinshipLines('child')).toStrictEqual([]);
});

test('counts for a guest only the links between who has died', () => {
  setViewer(null);
  const died = { ...probable, isDeceased: true };
  setFamily({ ...familyWith({ child: probable, father: died }), isGuest: true });
  const html = linesOf('grandfather');
  expect(html).toContain('data-go-to="father"');
  expect(html).not.toContain('data-go-to="child"');
  expect(kinshipLines('mother')).toStrictEqual([]);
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
  expect(linesOf('elder')).toContain(confidenceTexts.otherDegrees('bisavô/bisavó', 1));
  expect(linesOf('father')).not.toContain('por outro');
});

test('lists two other degrees together', () =>
  expect(confidenceTexts.otherDegrees('bisavô e trisavô', GRANDPARENT_LEVEL)).toContain(
    'por outros caminhos',
  ));
