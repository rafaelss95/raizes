import { expect, test } from 'vitest';
import type { Portrait } from '#source/client/family/portrait';
import { portraitProblems } from '#source/checks/portrait-rules';
import { PortraitKind } from '#source/client/family/portrait';
import { withPortrait } from '#tests/support/portrait-people';
import { sampleFamily } from '#tests/support/sample-family';

const FILE = 'documents/portrait-1.webp';
const complete: Portrait = {
  address: 'https://example.test',
  credit: 'Oil by a painter, 1900.',
  file: FILE,
  kind: PortraitKind.IMAGINED,
};

function problemsOf(
  portrait: Portrait,
  paths: ReadonlyArray<string> = [FILE],
): ReadonlyArray<string> {
  return portraitProblems(paths, { ...sampleFamily, people: withPortrait('child', portrait) });
}

test('accepts a portrait with its picture and its source', () =>
  expect(problemsOf(complete)).toStrictEqual([]));

test('refuses a portrait without a picture on the site', () => {
  const problem = 'The portrait of person 1 of the family data has no picture';
  expect(problemsOf(complete, [])).toStrictEqual([problem]);
  expect(problemsOf({ ...complete, file: 'icons/face.webp' }, ['icons/face.webp'])).toStrictEqual([
    problem,
  ]);
});

test('refuses a portrait that does not say where it comes from', () => {
  expect(problemsOf({ file: FILE, kind: PortraitKind.IMAGINED })).toStrictEqual([
    'The portrait of person 1 of the family data does not say where it comes from',
    'The portrait of person 1 of the family data is imagined and has no address of its source',
  ]);
  expect(problemsOf({ credit: 'Card', file: FILE, kind: PortraitKind.PHOTO })).toStrictEqual([]);
});
