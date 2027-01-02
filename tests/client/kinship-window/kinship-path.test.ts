import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { pathBetween } from '#source/client/family/kinship-path';
import { kinshipPath } from '#source/client/kinship-window/kinship-path';
import { copiedKinship, kinshipSentence } from '#source/client/kinship-window/kinship-sentence';
import { sampleFamily } from '#tests/support/sample-family';

const WIDTH_IN_PIXELS = 320;

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test('says how one person relates to the other', () => {
  const sentence = kinshipSentence('child', 'grandfather');
  expect(sentence).toContain('net');
  expect(kinshipSentence('grandfather', 'child')).toContain('avô');
  expect(copiedKinship('child', 'grandfather')).toContain(sentence);
});

test('speaks to the viewer', () => {
  setViewer('child');
  expect(kinshipSentence('child', 'grandfather')).toMatch(/^Você/u);
});

test('draws the way up to a grandparent in one stroke for each generation', () => {
  const path = kinshipPath(pathBetween('child', 'grandfather'), WIDTH_IN_PIXELS);
  expect(path.points.map(({ step }) => step.id)).toStrictEqual(['child', 'father', 'grandfather']);
  expect(path.strokes.map(({ isReversed }) => isReversed)).toStrictEqual([true, true]);
  const heights = path.points.map((point) => point.y);
  expect(heights).toStrictEqual(heights.toSorted((one, other) => other - one));
});

test('keeps every figure inside the width', () => {
  const path = kinshipPath(pathBetween('half', 'companion'), WIDTH_IN_PIXELS);
  for (const point of path.points) {
    expect(point.x).toBeGreaterThan(0);
    expect(point.x).toBeLessThan(WIDTH_IN_PIXELS);
  }
});
