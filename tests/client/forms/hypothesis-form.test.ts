import { beforeEach, expect, test } from 'vitest';
import { closeWindow, openWindows, showWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { messageState } from '#source/client/controls/message-state';
import { formCopy, hypothesisCopy } from '#source/client/texts/forms-texts';
import { controlOf, pressPageKey } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { sentBody, stubApi } from '#tests/client/forms/fakes/stubbed-api';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

beforeEach(() => {
  startSampleControls();
  pageAction('openQuestions')('grandfather');
});

function chooseCorrection(): void {
  controlOf('hypothesis-action').value = 'ajuste';
  controlOf('hypothesis-action').fire('change');
}

function isListOpen(): boolean {
  return openWindows().has(WindowName.QUESTIONS);
}

function openRow(id: string): void {
  pageAction('openHypothesisReview')(id, 'grandfather');
}

async function send(): Promise<void> {
  controlOf('hypothesis-form').fire('submit');
  await passTime(0);
}

test('opens the review of a hypothesis from its row', () => {
  openRow('outside');
  expect(isListOpen()).toBe(false);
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

test('says when the hypothesis is already in the tree', () => {
  openRow('inside');
  expect(controlOf('hypothesis-name').textContent).toBe('Born in 1930');
  expect(controlOf('hypothesis-meaning').textContent).toBe(hypothesisCopy.insideTree);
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
  expect(isListOpen()).toBe(true);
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
  expect(isListOpen()).toBe(true);
  openRow('outside');
  controlOf('hypothesis-message').value = 'A story';
  pressPageKey('Escape');
  expect(controlOf('confirm-modal').hidden).toBe(false);
  controlOf('confirm-discard').click();
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(isListOpen()).toBe(true);
});

test('closes with Escape back to the list', () => {
  openRow('outside');
  pressPageKey('Escape');
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(isListOpen()).toBe(true);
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
  closeWindow(WindowName.QUESTIONS);
  showWindows(new Map([[WindowName.HYPOTHESIS, 'outside']]));
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
  controlOf('hypothesis-cancel').click();
  expect(isListOpen()).toBe(false);
});

test('leaves the list closed when the address goes back past it', () => {
  openRow('outside');
  showWindows(new Map());
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(isListOpen()).toBe(false);
});
