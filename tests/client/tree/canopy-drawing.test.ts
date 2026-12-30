import { beforeEach, expect, test, vi } from 'vitest';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { canopyDrawingHtml } from '#source/client/tree/canopy-drawing';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { inkPalettes } from '#source/client/tree/leaf-spray';
import { linesDrawingHtml } from '#source/client/tree/lines-drawing';
import { familyWith } from '#tests/support/linked-family';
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

test('draws gaps only in the probable links', () => {
  const probable = { proof: Proof.PROBABLE };
  setFamily(familyWith({ child: probable, father: probable }));
  const layout = canopyLayout('child', Reach.DIRECT, allBranches);
  expect(canopyDrawingHtml(layout)).toContain('class="limb-gaps"');
  expect(linesDrawingHtml(layout)).toContain('stroke-dasharray="9 7"');
  const proven = { proof: Proof.CERTIFICATE };
  setFamily(familyWith({ child: proven, father: proven }));
  expect(canopyDrawingHtml(layout)).not.toContain('class="limb-gaps"');
  expect(linesDrawingHtml(layout)).not.toContain('stroke-dasharray="9 7"');
});
