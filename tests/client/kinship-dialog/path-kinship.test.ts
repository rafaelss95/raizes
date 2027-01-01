import { beforeEach, expect, test } from 'vitest';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { pathKinship } from '#source/client/kinship-dialog/path-kinship';
import { cousinsWith } from '#tests/support/shared-ancestors';

const partners = ['father', 'mother'];

beforeEach(() => {
  setViewer(null);
  setFamily(cousinsWith({}));
});

test('tells when an ancestor is of both', () => {
  expect(pathKinship('elder', partners)).toMatch(/^avô.* dos dois$/u);
});

test('tells whose parent each one on the way is', () => {
  expect(pathKinship('first-brother', partners)).toMatch(/^pai.* de Ana$/u);
  setViewer('father');
  expect(pathKinship('first-brother', partners)).toMatch(/^seu pai/u);
});

test('tells the nearest kinship when the two are of different generations', () => {
  expect(pathKinship('elder', ['first-brother', 'mother'])).toMatch(/^pai/u);
});

test('tells nothing about who is not an ancestor', () => {
  expect(pathKinship('child', partners)).toBeNull();
});
