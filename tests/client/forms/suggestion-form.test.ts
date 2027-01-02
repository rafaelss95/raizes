import { afterEach, expect, test } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { StorageKey, storedText } from '#source/client/app/browser-storage';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { messageState } from '#source/client/controls/message-state';
import { formCopy, suggestionCopy } from '#source/client/texts/forms-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { controlOf } from '#tests/client/controls/fakes/controls-page';
import { startSampleControls } from '#tests/client/controls/fakes/started-controls';
import { sentBody, stubApi } from '#tests/client/forms/fakes/stubbed-api';
import { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import { passTime } from '#tests/client/scenes/fakes/fake-page';
import { roleAs } from '#tests/support/access-role';

const SENT = '{"ok":true}';

async function send(): Promise<void> {
  controlOf('suggestion-form').fire('submit');
  await passTime(0);
}

function status(): FakeElement {
  return controlOf('suggestion-status');
}

afterEach(() => setAccessRole(roleAs(AccessProfile.FAMILY)));

test('offers no suggestion to who edits the person directly', () => {
  startSampleControls();
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  for (const personId of [null, 'aunt', 'nobody']) {
    pageAction('openSuggestion')(personId);
    expect(controlOf('suggestion-modal').hidden).toBe(true);
    expect(openWindows().has(WindowName.SUGGESTION)).toBe(false);
  }
});

test('sends a suggestion about a person', async () => {
  startSampleControls();
  const request = stubApi({ body: SENT });
  pageAction('openSuggestion')('aunt');
  controlOf('suggestion-message').value = ' She was born in 1960. ';
  await send();
  expect(request).toHaveBeenCalledExactlyOnceWith('/api/sugestoes', expect.anything());
  expect(sentBody(request)).toStrictEqual({
    arquivos: [],
    autor: 'Ana Clara do Bosque Lago',
    mensagem: 'She was born in 1960.',
    pessoaId: 'aunt',
    pessoaNome: 'Eva do Bosque',
    tipo: 'pessoa',
  });
  expect(controlOf('suggestion-modal').hidden).toBe(true);
  expect(controlOf('suggestion-message').value).toBe('');
  expect(messageState.current().toast.text).toBe(suggestionCopy.sent);
  expect(storedText(StorageKey.AUTHOR)).toBe('Ana Clara do Bosque Lago');
});

test('sends a general suggestion', async () => {
  startSampleControls();
  const request = stubApi({ body: SENT });
  controlOf('suggestion-button').click();
  controlOf('suggestion-message').value = 'A cousin is missing';
  await send();
  expect(sentBody(request)).toMatchObject({
    pessoaId: '',
    pessoaNome: suggestionCopy.generalPerson,
    tipo: 'geral',
  });
});

test('asks for the name and the message before it sends', async () => {
  startSampleControls();
  const request = stubApi();
  controlOf('suggestion-button').click();
  await send();
  expect(status().textContent).toBe(suggestionCopy.messageMissing);
  controlOf('suggestion-sender').value = '__other__';
  await send();
  expect(status().textContent).toBe(formCopy.nameMissing);
  expect(FakeElement.focused).toBe(controlOf('suggestion-sender-other'));
  expect(request).not.toHaveBeenCalled();
});

test.each([
  { answers: [{ body: '{"error":"Try later"}', status: 429 }], text: 'Try later' },
  { answers: [{ body: '{"error":""}', status: 500 }], text: formCopy.failure },
  { answers: [{ body: 'not json', status: 502 }], text: formCopy.failure },
  { answers: [{ body: SENT, status: 500 }], text: formCopy.failure },
  { answers: [], text: formCopy.offline },
])('keeps the message when sending fails', async ({ answers, text }) => {
  startSampleControls();
  stubApi(...answers);
  controlOf('suggestion-button').click();
  controlOf('suggestion-message').value = 'A story';
  await send();
  expect(status().textContent).toBe(text);
  expect(status()).toMatchObject({ className: 'suggestion-message error' });
  expect(controlOf('suggestion-message').value).toBe('A story');
  expect(controlOf('suggestion-send').disabled).toBe(false);
  expect(controlOf('suggestion-modal').hidden).toBe(false);
});

test('shows that it is saving and blocks a second send', () => {
  startSampleControls();
  stubApi({ body: SENT });
  controlOf('suggestion-button').click();
  controlOf('suggestion-message').value = 'A story';
  controlOf('suggestion-form').fire('submit');
  expect(status().textContent).toBe(formCopy.saving);
  expect(controlOf('suggestion-send').disabled).toBe(true);
});

test('closes with a click outside but not inside', () => {
  startSampleControls();
  controlOf('suggestion-button').click();
  controlOf('suggestion-box').click();
  expect(controlOf('suggestion-modal').hidden).toBe(false);
  controlOf('suggestion-modal').click();
  expect(controlOf('suggestion-modal').hidden).toBe(true);
});

test('keeps a message written while the last one is sent', async () => {
  startSampleControls();
  stubApi({ body: SENT });
  controlOf('suggestion-button').click();
  controlOf('suggestion-message').value = 'A story';
  controlOf('suggestion-form').fire('submit');
  controlOf('suggestion-message').value = 'Another story';
  await passTime(0);
  expect(controlOf('suggestion-message').value).toBe('Another story');
  expect(controlOf('suggestion-modal').hidden).toBe(false);
  expect(messageState.current().toast.text).toBe(suggestionCopy.sent);
});

test('closes with the cross of the title', () => {
  startSampleControls();
  pageAction('openSuggestion')(null);
  controlOf('suggestion-close').click();
  expect(controlOf('suggestion-modal').hidden).toBe(true);
});

test('returns the focus to what opened it', () => {
  startSampleControls();
  controlOf('menu-button').focus();
  pageAction('openSuggestion')(null);
  expect(FakeElement.focused).toBe(controlOf('suggestion-sender-button'));
  controlOf('suggestion-cancel').click();
  expect(FakeElement.focused).toBe(controlOf('menu-button'));
});
