import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { directRelatives, familyGroups } from '#source/client/views/generation-groups';
import { visibleLevels } from '#source/client/views/generation-levels';
import { generationsHtml } from '#source/client/views/generation-sections';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.branches = ['lago', 'bosque'];
  viewState.rootId = 'child';
});

test('groups the parents with who each one married', () => {
  const ids = ['father', 'mother', 'stepmother', 'aunt', 'companion'];
  const groups = familyGroups(ids, directRelatives('child'));
  const [parents] = groups;
  expect(parents).toMatchObject({
    isDirect: true,
    origin: 'Beto é filho de Gil e Helena',
    people: [
      { id: 'father', note: '' },
      { id: 'mother', note: 'foi casada com Beto' },
      { id: 'stepmother', note: 'casada com Beto' },
    ],
    title: 'Pai e mãe',
  });
  expect(groups.slice(1).map((group) => group.title)).toStrictEqual(['Tia', 'Companheiro da tia']);
});

test('names the parents nobody has above by their child', () => {
  const [group] = familyGroups(['grandfather', 'grandmother'], directRelatives('child'));
  expect(group).toMatchObject({ origin: 'pais de Beto', title: 'Avô e avó' });
});

test('hides the people outside the chosen branches', () => {
  viewState.branches = ['bosque'];
  const ids = [...visibleLevels().keys()];
  expect(ids).toContain('aunt');
  expect(ids).toContain('companion');
  expect(ids).not.toContain('grandfather');
});

test('draws one section for each generation, the oldest first', () => {
  const html = generationsHtml();
  const levels = [...html.matchAll(/data-level="(-?\d)"/gu)].map(([, level]) => level);
  expect(levels).toStrictEqual(['2', '1', '0']);
  expect(html).toContain('<h2>Geração de Ana Clara</h2><span>2 pessoas</span>');
  expect(html).toContain('<h3>Base da árvore<small>filha de Beto e Clara</small>');
});

test('speaks to the viewer and names the younger generations', () => {
  setViewer('grandfather');
  viewState.rootId = 'grandfather';
  const html = generationsHtml();
  expect(html).toContain('<h2>Sua geração</h2>');
  expect(html).toContain('<h2>Geração dos filhos</h2>');
  viewState.rootId = 'aunt';
  expect(generationsHtml()).toContain('<h2>Geração seguinte</h2>');
});
