import { beforeEach, expect, test } from 'vitest';
import { showWindows, WindowName } from '#source/client/app/open-windows';
import { formCopy, hypothesisCopy } from '#source/client/texts/forms-texts';
import {
  controlOf,
  controlsMatching,
  pressPageKey,
} from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { sentBody, stubApi } from '#tests/client/forms/fakes/stubbed-api';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { passTime } from '#tests/client/scenes/fakes/fake-page';

const HYPOTHESIS_COUNT = 2;

beforeEach(() => {
  startSampleControls();
  controlOf('hypotheses-button').click();
});

function chooseCorrection(): void {
  controlOf('hypothesis-action').value = 'ajuste';
  controlOf('hypothesis-action').fire('change');
}

async function send(): Promise<void> {
  controlOf('hypothesis-form').fire('submit');
  await passTime(0);
}

test('opens the review of a hypothesis from its row', () => {
  controlOf('row-outside').click();
  expect(controlOf('hypotheses-modal').hidden).toBe(true);
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
  expect(controlOf('hypothesis-name').textContent).toBe('Is Gil a cousin?');
  expect(controlOf('hypothesis-branch').textContent).toBe('Lago');
  expect(controlOf('hypothesis-meaning').textContent).toBe(hypothesisCopy.outsideTree);
  expect(controlOf('hypothesis-detail-label').textContent).toBe(hypothesisCopy.optionalDetails);
  chooseCorrection();
  expect(controlOf('hypothesis-detail-label').textContent).toBe(hypothesisCopy.requiredDetails);
});

test('turns the title of each hypothesis into a button', () => {
  const buttons = controlsMatching('.hypothesis-button');
  expect(buttons).toHaveLength(HYPOTHESIS_COUNT);
  buttons.at(1)?.fire('click');
  expect(controlOf('hypothesis-name').textContent).toBe('Born in 1930');
  expect(controlOf('hypothesis-meaning').textContent).toBe(hypothesisCopy.insideTree);
});

test('leaves the links of a row alone', () => {
  controlOf('row-link').click();
  controlOf('row-plain').click();
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
});

test('sends an approval without details', async () => {
  const request = stubApi({ body: '{"ok":true}' });
  controlOf('row-outside').click();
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
  expect(controlOf('hypotheses-modal').hidden).toBe(false);
  expect(controlOf('toast').textContent).toBe(hypothesisCopy.sent);
});

test('asks for the name and the details of a correction', async () => {
  const request = stubApi();
  controlOf('row-outside').click();
  chooseCorrection();
  await send();
  expect(controlOf('hypothesis-status').textContent).toBe(hypothesisCopy.detailsMissing);
  controlOf('hypothesis-sender').value = '__other__';
  await send();
  expect(controlOf('hypothesis-status').textContent).toBe(formCopy.nameMissing);
  expect(request).not.toHaveBeenCalled();
});

test('returns to the list and asks before it discards', () => {
  controlOf('row-outside').click();
  controlOf('hypothesis-cancel').click();
  expect(controlOf('hypotheses-modal').hidden).toBe(false);
  controlOf('row-outside').click();
  controlOf('hypothesis-message').value = 'A story';
  pressPageKey('Escape');
  expect(controlOf('confirm-modal').hidden).toBe(false);
  controlOf('confirm-discard').click();
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(controlOf('hypotheses-modal').hidden).toBe(false);
});

test('closes with Escape back to the list and to its button', () => {
  controlOf('row-outside').click();
  pressPageKey('Escape');
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(controlOf('hypotheses-modal').hidden).toBe(false);
  expect(FakeElement.focused).toBe(controlsMatching('.hypothesis-button').at(0));
});

test('leaves alone another review that opened while the last one is sent', async () => {
  stubApi({ body: '{"ok":true}' });
  controlOf('row-outside').click();
  controlOf('hypothesis-form').fire('submit');
  controlOf('hypothesis-cancel').click();
  controlOf('row-inside').click();
  await passTime(0);
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
  expect(controlOf('hypothesis-name').textContent).toBe('Born in 1930');
});

test('goes back to the page when the review did not come from the list', () => {
  pressPageKey('Escape');
  showWindows(new Map([[WindowName.HYPOTHESIS, 'outside']]));
  expect(controlOf('hypothesis-modal').hidden).toBe(false);
  controlOf('hypothesis-cancel').click();
  expect(controlOf('hypotheses-modal').hidden).toBe(true);
});

test('leaves the list closed when the address goes back past it', () => {
  controlOf('row-outside').click();
  showWindows(new Map());
  expect(controlOf('hypothesis-modal').hidden).toBe(true);
  expect(controlOf('hypotheses-modal').hidden).toBe(true);
});
