import { beforeEach, expect, test } from 'vitest';
import { showWindows } from '#source/client/app/open-windows';
import {
  controlOf,
  controlsMatching,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

beforeEach(() => {
  startSampleControls();
  controlOf('suggestion-button').click();
});

function writeAndCancel(): void {
  controlOf('suggestion-message').value = 'A story';
  controlOf('suggestion-message').focus();
  controlOf('suggestion-cancel').click();
}

test('closes an untouched form without asking', () => {
  controlOf('suggestion-cancel').click();
  expect(controlOf('confirm-modal').hidden).toBe(true);
  expect(controlOf('suggestion-modal').hidden).toBe(true);
});

test('asks before it discards what was written', () => {
  writeAndCancel();
  expect(controlOf('confirm-modal').hidden).toBe(false);
  expect(controlOf('suggestion-modal').hidden).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('confirm-keep'));
  controlOf('confirm-discard').click();
  expect(controlOf('confirm-modal').hidden).toBe(true);
  expect(controlOf('suggestion-modal').hidden).toBe(true);
  expect(controlOf('suggestion-message').value).toBe('');
});

test('keeps what was written with the button or a click outside', () => {
  writeAndCancel();
  controlOf('confirm-keep').click();
  expect(controlOf('confirm-modal').hidden).toBe(true);
  expect(controlOf('suggestion-message').value).toBe('A story');
  expect(FakeElement.focused).toBe(controlOf('suggestion-message'));
  writeAndCancel();
  controlOf('confirm-modal').click();
  expect(controlOf('confirm-modal').hidden).toBe(true);
  expect(controlOf('suggestion-modal').hidden).toBe(false);
});

test('asks with Escape and keeps the text with another', () => {
  controlOf('suggestion-message').value = 'A story';
  pressPageKey('Escape');
  expect(controlOf('confirm-modal').hidden).toBe(false);
  pressPageKey('Escape');
  expect(controlOf('confirm-modal').hidden).toBe(true);
  expect(controlOf('suggestion-modal').hidden).toBe(false);
});

test('keeps the form open when the address asks to close it again', () => {
  controlOf('suggestion-message').value = 'A story';
  showWindows(new Map());
  showWindows(new Map());
  expect(controlOf('confirm-modal').hidden).toBe(false);
  expect(controlOf('suggestion-modal').hidden).toBe(false);
});

test('closes an untouched form while it asks about another', () => {
  controlOf('suggestion-cancel').click();
  const [review] = controlsMatching('.hypothesis-button');
  review?.fire('click');
  controlOf('suggestion-button').click();
  controlOf('suggestion-message').value = 'A story';
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
  showWindows(new Map());
  expect(controlOf('confirm-modal').hidden).toBe(false);
  expect(controlOf('suggestion-modal').hidden).toBe(false);
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
});
