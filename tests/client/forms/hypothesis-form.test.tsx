import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { closeWindow, showWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { showToast } from '#source/client/controls/messages';
import { startHypothesisForm } from '#source/client/forms/hypothesis-form';
import { startQuestions } from '#source/client/questions/questions-window';
import { commonTexts } from '#source/client/texts/common-texts';
import { formCopy, hypothesisCopy } from '#source/client/texts/forms-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  choose,
  discard,
  isOpen,
  press,
  send,
  showFormPage,
  statusText,
  VIEWER_NAME,
  write,
} from '#tests/client/forms/fakes/form-page';
import { sentBody, stubApi } from '#tests/client/forms/fakes/stubbed-api';
import { answered } from '#tests/client/windows/screen-page';

const SENT = '{"ok":true}';
vi.mock(import('#source/client/controls/messages'), { spy: true });

beforeEach(async () => {
  vi.clearAllMocks();
  await showFormPage(() => {
    startHypothesisForm();
    startQuestions();
    registerPageActions({ openPerson: vi.fn<(id: string) => void>() });
  });
  await answered(() => pageAction('openQuestions')('grandfather'));
});

function openRow(id: string): Promise<void> {
  return answered(() => pageAction('openHypothesisReview')(id, 'grandfather'));
}

function summary(): HTMLElement {
  return screen.getByTestId('summary');
}

test('opens the review of a hypothesis from its row', async () => {
  await openRow('outside');
  expect(isOpen(WindowName.QUESTIONS)).toBe(false);
  expect(summary()).toHaveTextContent('Is Gil a cousin?');
  expect(summary()).toHaveTextContent('Lago');
  expect(summary()).toHaveTextContent(hypothesisCopy.outsideTree);
  const name = screen.getByRole('combobox', { name: pageCopy.yourName });
  await waitFor(() => expect(name).toHaveFocus());
  expect(screen.getByRole('textbox', { name: hypothesisCopy.optionalDetails })).toBeVisible();
  await choose(pageCopy.hypothesisAction, pageCopy.adjust);
  expect(screen.getByRole('textbox', { name: hypothesisCopy.requiredDetails })).toBeVisible();
});

test('says when the hypothesis is already in the tree', async () => {
  await openRow('inside');
  expect(summary()).toHaveTextContent('Born in 1930');
  expect(summary()).toHaveTextContent(hypothesisCopy.insideTree);
});

test('sends an approval without details', async () => {
  await openRow('outside');
  const request = stubApi({ body: SENT });
  await send();
  expect(sentBody(request)).toStrictEqual({
    acao: 'aprovar',
    autor: VIEWER_NAME,
    hipoteseId: 'outside',
    hipoteseTitulo: 'Is Gil a cousin?',
    mensagem: '',
    tipo: 'hipotese',
  });
  expect(isOpen(WindowName.HYPOTHESIS)).toBe(false);
  expect(isOpen(WindowName.QUESTIONS)).toBe(true);
  expect(showToast).toHaveBeenCalledExactlyOnceWith(hypothesisCopy.sent);
});

test('asks for the name and the details of a correction', async () => {
  await openRow('outside');
  const request = stubApi();
  await choose(pageCopy.hypothesisAction, pageCopy.adjust);
  await send();
  expect(statusText()).toBe(hypothesisCopy.detailsMissing);
  await choose(pageCopy.yourName, 'Outra pessoa');
  await send();
  expect(statusText()).toBe(formCopy.nameMissing);
  expect(request).not.toHaveBeenCalled();
});

test('returns to the list and asks before it discards', async () => {
  await openRow('outside');
  await press(pageCopy.cancel);
  expect(isOpen(WindowName.QUESTIONS)).toBe(true);
  await openRow('outside');
  write(hypothesisCopy.optionalDetails, 'A story');
  await press(pageCopy.cancel);
  expect(isOpen(WindowName.HYPOTHESIS)).toBe(true);
  expect(isOpen(WindowName.QUESTIONS)).toBe(false);
  await discard();
  expect(isOpen(WindowName.HYPOTHESIS)).toBe(false);
  expect(isOpen(WindowName.QUESTIONS)).toBe(true);
});

test.each([
  {
    close: (): void => {
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    },
    way: 'Escape',
  },
  {
    close: (): void => screen.getByRole('button', { name: commonTexts.close }).click(),
    way: 'the cross',
  },
  { close: (): void => screen.getByRole('dialog').click(), way: 'a press outside' },
])('closes with $way back to the list', async ({ close }) => {
  await openRow('outside');
  await answered(close);
  expect(isOpen(WindowName.HYPOTHESIS)).toBe(false);
  expect(isOpen(WindowName.QUESTIONS)).toBe(true);
});

test('leaves alone another review that opened while the last one is sent', async () => {
  const { promise, resolve } = Promise.withResolvers<Response>();
  await openRow('outside');
  vi.stubGlobal('fetch', () => promise);
  await send();
  await press(pageCopy.cancel);
  await openRow('inside');
  await answered(() => resolve(new Response(SENT)));
  expect(summary()).toHaveTextContent('Born in 1930');
  expect(isOpen(WindowName.QUESTIONS)).toBe(false);
});

test('goes back to the page when the review did not come from the list', async () => {
  await openRow('outside');
  await answered(() => showWindows(new Map()));
  await answered(() => closeWindow(WindowName.QUESTIONS));
  await answered(() => showWindows(new Map([[WindowName.HYPOTHESIS, 'outside']])));
  expect(isOpen(WindowName.HYPOTHESIS)).toBe(true);
  await press(pageCopy.cancel);
  expect(isOpen(WindowName.QUESTIONS)).toBe(false);
});

test('leaves the list closed when the address goes back past it', async () => {
  await openRow('outside');
  await answered(() => showWindows(new Map()));
  expect(isOpen(WindowName.HYPOTHESIS)).toBe(false);
  expect(isOpen(WindowName.QUESTIONS)).toBe(false);
});

test('stays closed for an unknown hypothesis', async () => {
  await openRow('nothing');
  expect(isOpen(WindowName.HYPOTHESIS)).toBe(false);
});
