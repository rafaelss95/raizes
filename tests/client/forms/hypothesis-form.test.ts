import { beforeEach, expect, test } from 'vitest';
import { showWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { messageState } from '#source/client/controls/message-state';
import { formCopy, hypothesisCopy } from '#source/client/texts/forms-texts';
import {
  controlLike,
  controlOf,
  controlsLike,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { sentBody, stubApi } from '#tests/client/forms/fakes/stubbed-api';
import { anyValue } from '#tests/client/scenes/fakes/element-look';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const HYPOTHESIS_COUNT = 2;

beforeEach(() => {
  startSampleControls();
  pageAction('openQuestions')('grandfather');
});

function chooseCorrection(): void {
  controlOf('hypothesis-action').value = 'ajuste';
  controlOf('hypothesis-action').fire('change');
}

function openRow(id: string): void {
  controlLike({ data: { hypothesisId: id } }).fire('click');
}

async function send(): Promise<void> {
  controlOf('hypothesis-form').fire('submit');
  await passTime(0);
}

test('opens the review of a hypothesis from its row', () => {
  openRow('outside');
  expect(controlOf('questions-modal').hidden).toBe(true);
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
  expect(controlOf('hypothesis-name').textContent).toBe('Is Gil a cousin?');
  expect(controlOf('hypothesis-branch').textContent).toBe('Lago');
  expect(controlOf('hypothesis-meaning').textContent).toBe(hypothesisCopy.outsideTree);
  expect(controlOf('hypothesis-detail-label').textContent).toBe(hypothesisCopy.optionalDetails);
  chooseCorrection();
  expect(controlOf('hypothesis-detail-label').textContent).toBe(hypothesisCopy.requiredDetails);
});

test('closes with the cross of the title', () => {
  openRow('outside');
  controlOf('hypothesis-close').click();
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
});

test('makes a button of the title of each hypothesis', () => {
  const buttons = controlsLike({ data: { hypothesisId: anyValue } });
  expect(buttons).toHaveLength(HYPOTHESIS_COUNT);
  buttons.at(1)?.fire('click');
  expect(controlOf('hypothesis-name').textContent).toBe('Born in 1930');
  expect(controlOf('hypothesis-meaning').textContent).toBe(hypothesisCopy.insideTree);
});

test('leaves the links of a row alone', () => {
  controlLike({ inside: { part: 'hypothesis' }, role: 'link' }).fire('click');
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  controlLike({ inside: { part: 'hypothesis' }, part: 'badge' }).fire('click');
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
});

test('sends an approval without details', async () => {
  const request = stubApi({ body: '{"ok":true}' });
  openRow('outside');
  await send();
  expect(sentBody(request)).toStrictEqual({
    acao: 'aprovar',
    autor: 'Ana Clara do Bosque Lago',
    hipoteseId: 'outside',
    hipoteseTitulo: 'Is Gil a cousin?',
    mensagem: '',
    tipo: 'hipotese',
  });
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(controlOf('questions-modal').hidden).toBe(false);
  expect(messageState.current().toast.text).toBe(hypothesisCopy.sent);
});

test('asks for the name and the details of a correction', async () => {
  const request = stubApi();
  openRow('outside');
  chooseCorrection();
  await send();
  expect(controlOf('hypothesis-status').textContent).toBe(hypothesisCopy.detailsMissing);
  controlOf('hypothesis-sender').value = '__other__';
  await send();
  expect(controlOf('hypothesis-status').textContent).toBe(formCopy.nameMissing);
  expect(request).not.toHaveBeenCalled();
});

test('returns to the list and asks before it discards', () => {
  openRow('outside');
  controlOf('hypothesis-cancel').click();
  expect(controlOf('questions-modal').hidden).toBe(false);
  openRow('outside');
  controlOf('hypothesis-message').value = 'A story';
  pressPageKey('Escape');
  expect(controlOf('confirm-modal').hidden).toBe(false);
  controlOf('confirm-discard').click();
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(controlOf('questions-modal').hidden).toBe(false);
});

test('closes with Escape back to the list and to its button', () => {
  openRow('outside');
  pressPageKey('Escape');
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(controlOf('questions-modal').hidden).toBe(false);
  expect(FakeElement.focused).toBe(controlsLike({ data: { hypothesisId: anyValue } }).at(0));
});

test('leaves alone another review that opened while the last one is sent', async () => {
  stubApi({ body: '{"ok":true}' });
  openRow('outside');
  controlOf('hypothesis-form').fire('submit');
  controlOf('hypothesis-cancel').click();
  openRow('inside');
  await passTime(0);
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
  expect(controlOf('hypothesis-name').textContent).toBe('Born in 1930');
});

test('goes back to the page when the review did not come from the list', () => {
  pressPageKey('Escape');
  showWindows(new Map([[WindowName.HYPOTHESIS, 'outside']]));
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
  controlOf('hypothesis-cancel').click();
  expect(controlOf('questions-modal').hidden).toBe(true);
});

test('leaves the list closed when the address goes back past it', () => {
  openRow('outside');
  showWindows(new Map());
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(controlOf('questions-modal').hidden).toBe(true);
});
