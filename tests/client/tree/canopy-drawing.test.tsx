import { render } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { CanopyLayout } from '#source/client/tree/canopy-types';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { TreeDrawing } from '#source/client/tree/canopy-drawing';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { canopyScene, partsOf } from '#source/client/tree/canopy-scene';
import { Nearness } from '#source/client/tree/scene-part';
import { treeInks } from '#source/client/tree/tree-ink';
import { familyWith } from '#tests/support/linked-family';
import { sampleFamily } from '#tests/support/sample-family';

const allBranches = ['lago', 'bosque'];
const LIMB_PATTERN = /class="limb"/gu;

function drawingOf(layout: CanopyLayout, litIds: ReadonlySet<string> | null = null): string {
  const scene = canopyScene(layout);
  const look = {
    litIds,
    matchById: new Map(),
    nearnessByKey: new Map(partsOf(scene).map(({ key }) => [key, Nearness.NEAR])),
    newBudKeys: new Set<string>(),
    newcomerIds: new Set<string>(),
    scene,
    selectedId: null,
  };
  return render(
    <svg>
      <TreeDrawing look={look} />
    </svg>,
  ).container.innerHTML;
}

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setFamily(sampleFamily);
  viewState.view = ViewId.CANOPY;
});

test('draws one path for each limb, with an ink that follows the theme', () => {
  const layout = canopyLayout('child', Reach.COMPLETE, allBranches);
  const html = drawingOf(layout);
  expect(html.match(LIMB_PATTERN)).toHaveLength(layout.limbs.length);
  expect(html).toContain(treeInks.limb);
  expect(html).not.toContain('fill="#');
});

test('draws dashes to the empty places of the lines', () => {
  viewState.view = ViewId.LINES;
  const html = drawingOf(canopyLayout('child', Reach.DIRECT, allBranches));
  expect(html).toContain('data-child="child" data-parent="father"');
  expect(html).toContain('stroke-dasharray="3 5"');
});

test.each([
  { gaps: 'stroke-dasharray="5 8"', view: ViewId.CANOPY },
  { gaps: 'stroke-dasharray="7 7"', view: ViewId.LINES },
])('draws gaps only in the probable links of $view', ({ gaps, view }) => {
  viewState.view = view;
  const probable = { proof: Proof.PROBABLE };
  setFamily(familyWith({ child: probable, father: probable }));
  expect(drawingOf(canopyLayout('child', Reach.DIRECT, allBranches))).toContain(gaps);
  const proven = { proof: Proof.CERTIFICATE };
  setFamily(familyWith({ child: proven, father: proven }));
  expect(drawingOf(canopyLayout('child', Reach.DIRECT, allBranches))).not.toContain(gaps);
});

test.each([ViewId.CANOPY, ViewId.LINES])('lights only the way between the lit in %s', (view) => {
  viewState.view = view;
  const layout = canopyLayout('child', Reach.DIRECT, allBranches);
  expect(drawingOf(layout)).not.toContain('var(--accent)');
  const html = drawingOf(layout, new Set(['child', 'father']));
  const lit = html.split('<path').filter((path) => path.includes('var(--accent)'));
  expect(lit).not.toStrictEqual([]);
  expect(lit.every((path) => path.includes('opacity="1"'))).toBe(true);
  expect(lit.some((path) => path.includes('data-parent="mother"'))).toBe(false);
  expect(html).toContain('opacity="0.2"');
});
