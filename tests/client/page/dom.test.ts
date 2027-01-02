import { beforeEach, expect, test } from 'vitest';
import {
  cssVariable,
  elementOf,
  escapedHtml,
  isMotionReduced,
  isPhone,
} from '#source/client/page/dom';
import { MissingElementError } from '#source/errors/missing-element-error';
import { controlOf, showControlsPage } from '#tests/client/controls/fakes/controls-page';

beforeEach(() => showControlsPage({ isPhone: true }));

test('finds an element of the right kind', () => {
  expect(elementOf('sample-message', HTMLTextAreaElement)).toBe(controlOf('sample-message'));
  expect(() => elementOf('sample-message', HTMLButtonElement)).toThrow(MissingElementError);
  expect(() => elementOf('absent', HTMLElement)).toThrow(MissingElementError);
});

test('escapes every character that HTML reads as code', () =>
  expect(escapedHtml(`<a title="b">'c' & d`)).toBe(
    '&lt;a title=&quot;b&quot;&gt;&#39;c&#39; &amp; d',
  ));

test('reads the look of the screen', () => {
  expect(isPhone()).toBe(true);
  expect(isMotionReduced()).toBe(false);
  expect(cssVariable('--accent')).toBe('--accent');
});
