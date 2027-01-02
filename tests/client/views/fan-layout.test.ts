import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { TreeArea } from '#source/client/controls/drawer-space';
import { viewState, ViewId } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { fanSvg } from '#source/client/tree/fan/fan-drawing';
import {
  clearFanFamily,
  fanFamilies,
  fanFamiliesHtml,
  isFanFamilyChosen,
  toggleFanFamily,
} from '#source/client/views/fan-families';
import { fanLayout } from '#source/client/views/fan-layout';
import { setDrawnFan } from '#source/client/views/fan-store';
import { sampleFamily } from '#tests/support/sample-family';

const area = vi.hoisted(() => ({ height: 600, isCovered: false, left: 0, top: 0, width: 1200 }));
const GRANDPARENT_COUNT = 4;

vi.mock(import('#source/client/controls/drawer-space'), () => ({ treeArea: (): TreeArea => area }));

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
  const bothSides = fanFamiliesHtml(['grandfather', null, 'grandmother']);
  expect(bothSides).toContain('--order:0">Lago (avô paterno)<');
  expect(bothSides).toContain('--order:1">Lago (avô materno)<');
  const oneSide = fanFamiliesHtml([null, null, 'grandfather', 'grandmother']);
  expect(oneSide).toContain('--order:0">Lago (avô)<');
  expect(oneSide).toContain('--order:1">Lago (avó)<');
});

test('draws a slice for each ancestor and asks for the unknown ones', () => {
  const layout = fanLayout('child');
  const svg = fanSvg(layout);
  expect(svg.match(/data-quarters=/gu)).toHaveLength(layout.sectors.length);
  expect(svg).toContain('aria-label="Gil Lago Filho, Avô"');
  expect(svg).toContain('aria-label="Pai de Clara do Bosque ainda não identificado.');
  expect(svg).toContain('>1930–');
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
  const html = fanFamiliesHtml(['grandfather', null]);
  expect(html).toContain('--order:0">Lago<');
  expect(fanLayout('child').grandparents).toHaveLength(GRANDPARENT_COUNT);
});
