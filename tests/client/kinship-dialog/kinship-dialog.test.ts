import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { pathBetween } from '#source/client/family/kinship-path';
import { Slot, peopleHtml, resultHtml, slotHtml } from '#source/client/kinship-dialog/kinship-html';
import { kinshipPath } from '#source/client/kinship-dialog/kinship-path';
import { copiedKinship, kinshipSentence } from '#source/client/kinship-dialog/kinship-sentence';
import { kinshipDialogCopy } from '#source/client/texts/kinship-dialog-texts';
import { sampleFamily } from '#tests/support/sample-family';

const WIDTH_IN_PIXELS = 320;

beforeEach(() => {
  setFamily(sampleFamily);
  setViewer(null);
  viewState.rootId = 'child';
});

test('says how one person relates to the other', () => {
  const sentence = kinshipSentence('grandfather', 'child');
  expect(sentence).toContain('avô');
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

test('writes the result with both sentences', () => {
  const path = kinshipPath(pathBetween('child', 'aunt'), WIDTH_IN_PIXELS);
  const html = resultHtml('child', 'aunt', path);
  expect(html).toContain(kinshipSentence('aunt', 'child'));
  expect(html).toContain(kinshipSentence('child', 'aunt'));
});

test('lists the people that match, except the other side', () => {
  const html = peopleHtml('lago', 'father', 'child');
  expect(html).toContain('data-person="child" aria-current="true"');
  expect(html).not.toContain('data-person="father"');
  expect(peopleHtml('zzz', null, null)).toContain(kinshipDialogCopy.nobodyFound);
});

test('invites to choose when the side is empty', () => {
  expect(slotHtml(Slot.SECOND, null, true)).toContain(kinshipDialogCopy.choosePerson);
  expect(slotHtml(Slot.FIRST, 'child', false)).toContain('aria-expanded="false"');
});
