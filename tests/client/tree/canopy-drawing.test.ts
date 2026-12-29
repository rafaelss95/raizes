import { beforeEach, expect, test, vi } from 'vitest';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { canopyDrawingHtml } from '#source/client/tree/canopy-drawing';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { inkPalettes } from '#source/client/tree/leaf-spray';
import { linesDrawingHtml } from '#source/client/tree/lines-drawing';
import { sampleFamily } from '#tests/support/sample-family';

const allBranches = ['lago', 'bosque'];
const LIMB_PATTERN = /class="limb"/gu;
const page = { documentElement: { dataset: { theme: 'light' } } };

beforeEach(() => {
  vi.stubGlobal('document', page);
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  page.documentElement.dataset.theme = 'light';
  viewState.view = ViewId.CANOPY;
});

test('draws one path for each limb, with the ink of the theme', () => {
  const layout = canopyLayout('child', Reach.COMPLETE, allBranches);
  const html = canopyDrawingHtml(layout);
  expect(html.match(LIMB_PATTERN)).toHaveLength(layout.limbs.length);
  expect(html).toContain(inkPalettes.light.limb);
  page.documentElement.dataset.theme = 'dark';
  expect(canopyDrawingHtml(layout)).toContain(inkPalettes.dark.limb);
});

test('draws dashes to the empty places of the lines', () => {
  viewState.view = ViewId.LINES;
  const html = linesDrawingHtml(canopyLayout('child', Reach.DIRECT, allBranches));
  expect(html).toContain('data-parent="father" data-child="child"');
  expect(html).toContain('stroke-dasharray="3 5"');
});
