import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { directRelatives, familyGroups } from '#source/client/views/generation-groups';
import { visibleLevels } from '#source/client/views/generation-levels';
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
