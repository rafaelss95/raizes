import { expect, test } from '@playwright/test';
import {
  forgottenPictures,
  missingPictures,
  repeatedNames,
  missingParts,
  keylessWindows,
} from '#tests/screens/scene-coverage';

test('shows every window, view, report, visitor, and letter size in a picture', () =>
  expect(missingParts()).toStrictEqual([]));

test('closes every window with the escape key or says which ones stay', () =>
  expect(keylessWindows()).toStrictEqual([]));

test('keeps one picture of each screen and no forgotten one', () => {
  expect(repeatedNames()).toStrictEqual([]);
  expect(missingPictures()).toStrictEqual([]);
  expect(forgottenPictures()).toStrictEqual([]);
});
