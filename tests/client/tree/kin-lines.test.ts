import { beforeEach, expect, test, vi } from 'vitest';
import { Reach, viewState, ViewId } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { canopyLayout } from '#source/client/tree/canopy-layout';
import { chosenBuds } from '#source/client/tree/canopy-store';
import { unionMarksHtml } from '#source/client/tree/couples';
import { kinLinesHtml } from '#source/client/tree/kin-lines';
import { familyOfCousins } from '#tests/support/shared-ancestors';

const TOUCHING_KIN_SIGN_PATTERN = /between-cards" data-kin="(?:confirmed|probable)"/u;
const KIN_LINE_PATTERN = /class="kin-line"/gu;
const KIN_SIGN_PATTERN = /data-kin="(?:confirmed|probable)"/gu;

beforeEach(() => {
  vi.stubGlobal('innerHeight', 950);
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  viewState.branches = ['lago', 'bosque'];
  chosenBuds().clear();
  setFamily(familyOfCousins());
});

test.each([ViewId.CANOPY, ViewId.LINES])('draws one double line for the cousins in %s', (view) => {
  viewState.view = view;
  const layout = canopyLayout('child', Reach.DIRECT, viewState.branches);
  expect(kinLinesHtml(layout).match(KIN_LINE_PATTERN)).toHaveLength(1);
  const signs = unionMarksHtml(layout);
  expect(signs.match(KIN_SIGN_PATTERN)).toHaveLength(1);
  expect(signs).toContain('parentes)');
});

test('leaves the double line of touching cards to its sign', () => {
  viewState.view = ViewId.CANOPY;
  const layout = canopyLayout('father', Reach.DIRECT, viewState.branches);
  expect(kinLinesHtml(layout)).toBe('');
  expect(unionMarksHtml(layout)).toMatch(TOUCHING_KIN_SIGN_PATTERN);
});
