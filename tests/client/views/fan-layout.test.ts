import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { TreeArea } from '#source/client/controls/drawer-space';
import { viewState, ViewId } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import {
  clearFanFamily,
  familyButtons,
  fanFamilies,
  isFanFamilyChosen,
  toggleFanFamily,
} from '#source/client/views/fan-families';
import { fanLayout } from '#source/client/views/fan-layout';
import { setDrawnFan } from '#source/client/views/fan-store';
import { sampleFamily } from '#tests/support/sample-family';

const area = vi.hoisted(() => ({ height: 600, isCovered: false, left: 0, top: 0, width: 1200 }));
const GRANDPARENT_COUNT = 4;

vi.mock(import('#source/client/controls/drawer-space'), () => ({ treeArea: (): TreeArea => area }));

function labelsOf(ids: ReadonlyArray<string | null>): ReadonlyArray<string> {
  return familyButtons(ids).map(({ label }) => label);
}

beforeEach(() => {
  vi.stubGlobal('document', { documentElement: { dataset: { theme: 'light' } } });
  area.width = 1200;
  setFamily(sampleFamily);
  setViewer(null);
  clearFanFamily();
  viewState.branches = ['lago', 'bosque'];
  viewState.rootId = 'child';
  viewState.view = ViewId.FAN;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('gives every ancestor a place in the fan', () => {
  const layout = fanLayout('child');
  expect(layout.personIds).toStrictEqual([
    'child',
    'father',
    'mother',
    'grandfather',
    'grandmother',
  ]);
  expect(layout.grandparents).toStrictEqual(['grandfather', 'grandmother', null, null]);
  expect(layout.isUpright).toBe(false);
  expect(layout.measuredSize).toBe('1200x600');
  expect(layout.edges).toContainEqual({ child: 'father', parent: 'grandmother' });
});

test('stands the fan upright on a tall screen', () => {
  area.width = 390;
  const layout = fanLayout('child');
  expect(layout.isUpright).toBe(true);
  expect(layout.worldHeight).toBeGreaterThan(layout.worldWidth);
});

test('tells apart two families with the same name by the grandparent', () => {
  expect(labelsOf(['grandfather', null, 'grandmother'])).toStrictEqual([
    'Lago (avô paterno)',
    'Lago (avô materno)',
  ]);
  expect(labelsOf([null, null, 'grandfather', 'grandmother'])).toStrictEqual([
    'Lago (avô)',
    'Lago (avó)',
  ]);
});

test('lights one family of the grandparents at a time', () => {
  setDrawnFan(fanLayout('child'));
  expect(isFanFamilyChosen()).toBe(false);
  toggleFanFamily('grandfather');
  expect(fanFamilies().litIds).toStrictEqual(['grandmother']);
  expect(isFanFamilyChosen()).toBe(true);
  clearFanFamily();
  expect(fanFamilies().litIds).toStrictEqual(['grandfather', 'grandmother']);
});

test('names each family by its branch or by its surname', () => {
  const [button] = familyButtons(['grandfather', null]);
  expect(button).toMatchObject({ id: 'grandfather', label: 'Lago' });
  expect(fanLayout('child').grandparents).toHaveLength(GRANDPARENT_COUNT);
});
