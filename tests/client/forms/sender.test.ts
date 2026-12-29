import { expect, test } from 'vitest';
import { StorageKey } from '#source/client/app/browser-storage';
import { chosenSenderName } from '#source/client/forms/sender';
import { senderCopy } from '#source/client/texts/forms-texts';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';

const OTHER_PERSON = '__other__';

function openForm(stored: Readonly<Record<string, string>> = {}): void {
  startSampleControls({ stored });
  controlOf('suggestion-button').click();
}

test('suggests the name of the visitor', () => {
  openForm();
  expect(controlOf('suggestion-sender').value).toBe('child');
  expect(chosenSenderName('suggestion')).toBe('Ana Clara do Bosque Lago');
  expect(controlOf('suggestion-sender-other-field').hidden).toBe(true);
  expect(controlOf('suggestion-change-name').hidden).toBe(true);
});

test('asks for the name of someone outside the tree', () => {
  openForm();
  controlOf('suggestion-sender').value = OTHER_PERSON;
  controlOf('suggestion-sender').fire('change');
  expect(controlOf('suggestion-sender-other-field').hidden).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('suggestion-sender-other'));
  controlOf('suggestion-sender-other').value = '  Iris Campo ';
  expect(chosenSenderName('suggestion')).toBe('Iris Campo');
  controlOf('suggestion-sender').value = 'aunt';
  controlOf('suggestion-sender').fire('change');
  expect(controlOf('suggestion-sender-other-field').hidden).toBe(true);
  expect(chosenSenderName('suggestion')).toBe('Eva do Bosque');
});

test('keeps the name of the last message until it is changed', () => {
  openForm({ [StorageKey.AUTHOR]: 'Iris Campo' });
  const other = controlOf('suggestion-sender-other');
  expect(chosenSenderName('suggestion')).toBe('Iris Campo');
  expect(other.disabled).toBe(true);
  expect(other.getAttribute('aria-description')).toBe(senderCopy.lockedName);
  expect(FakeElement.focused).toBe(controlOf('suggestion-message'));
  controlOf('suggestion-change-name').click();
  expect(other.disabled).toBe(false);
  expect(other.getAttribute('aria-description')).toBeNull();
  expect(controlOf('suggestion-change-name').hidden).toBe(true);
  expect(FakeElement.focused).toBe(controlOf('suggestion-sender-button'));
});

test('fills in the linked person instead of the last name of the device', () => {
  startSampleControls({ linkedPersonId: 'aunt', stored: { [StorageKey.AUTHOR]: 'Iris Campo' } });
  controlOf('suggestion-button').click();
  expect(chosenSenderName('suggestion')).toBe('Eva do Bosque');
  expect(controlOf('suggestion-sender-button').disabled).toBe(false);
  expect(FakeElement.focused).toBe(controlOf('suggestion-message'));
});
