import { beforeEach, expect, test, vi } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { startMysteries } from '#source/client/mysteries/mysteries-dialog';
import { MysteryTab } from '#source/client/mysteries/mysteries-markup';
import { MysterySection } from '#source/client/mysteries/mystery-section';
import { wrongFileKindText } from '#source/client/texts/forms-texts';
import { mysteriesTexts, sectionTexts } from '#source/client/texts/mysteries-texts';
import { serveWorker } from '#tests/client/access/fakes/served-worker';
import { settledAnswers } from '#tests/client/access/fakes/settled-answers';
import { showAddress } from '#tests/client/app/fakes/fake-history';
import {
  controlMatching,
  controlOf,
  controlsMatching,
  showControlsPage,
} from '#tests/client/controls/fakes/controls-page';
import { memoryStore } from '#tests/support/memory-store';
import { mysteryFamily } from '#tests/support/mystery-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const FUTURE = '2126-01-01T00:00:00Z';
const MYSTERY_COUNT = 4;
const copyText = vi.fn<(text: string) => Promise<void>>();
const paper = new File(['paper'], 'paper.pdf', { type: 'application/pdf' });
const selectAllChildren = vi.fn<(element: unknown) => void>();
const showToast = vi.fn<(text: string) => void>();

async function openAs(email: string, id = '', look: MysteriesLook = {}): Promise<void> {
  const { family = mysteryFamily(), store = memoryStore() } = look;
  showControlsPage();
  showAddress('');
  setFamily(family);
  serveWorker(email, store);
  registerPageActions({ showToast });
  startMysteries();
  await settledAnswers();
  pageAction('openMysteries')(id);
  await settledAnswers();
}

function bodyText(): string {
  return controlOf('mysteries-body').textContent;
}

function chooseFiles(...files: ReadonlyArray<File>): void {
  const field = controlOf('find-files');
  field.files = files;
  field.fire('change');
}

function press(selector: string): void {
  controlMatching(selector).fire('click');
}

async function send(note: string): Promise<void> {
  controlOf('find-note').value = note;
  controlOf('find-form').requestSubmit();
  await settledAnswers();
}

beforeEach(() => {
  viewState.rootId = 'child';
});

test('shows the questions to the family without what is private', async () => {
  await openAs(RELATIVE_EMAIL);
  expect(controlsMatching('[data-mystery-id]')).toHaveLength(MYSTERY_COUNT);
  expect(controlsMatching('[data-tab]')).toHaveLength(0);
  expect(bodyText()).toContain(sectionTexts.parents);
  press('[data-mystery-id="grandfather"]');
  expect(bodyText()).toContain('Was he a baker?');
  expect(bodyText()).toContain(mysteriesTexts.whereHint);
  expect(bodyText()).not.toContain(mysteriesTexts.agentTitle);
  expect(controlsMatching('[data-found]')).toHaveLength(0);
  press('[data-back]');
  press('[data-mystery-id="cousin"]');
  expect(bodyText()).toContain(mysteriesTexts.withoutClue);
});

test('gives a guest nothing to review', async () => {
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather', {
    family: { ...mysteryFamily(), isGuest: true },
  });
  expect(bodyText()).toContain('Was he a baker?');
  expect(controlsMatching('.hypothesis-button')).toHaveLength(0);
  expect(controlsMatching('[data-copy]')).toHaveLength(0);
});

test('asks again who the reader is after a failure', async () => {
  showControlsPage();
  setFamily(mysteryFamily());
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  startMysteries();
  await settledAnswers();
  pageAction('openMysteries')();
  await settledAnswers();
  expect(controlsMatching('[data-tab]')).toHaveLength(0);
  serveWorker(ADMINISTRATOR_EMAIL);
  pageAction('openMysteries')();
  await settledAnswers();
  expect(controlsMatching('[data-tab]')).not.toHaveLength(0);
});

test('keeps the role when an older question about it fails late', async () => {
  const late = Promise.withResolvers<Response>();
  showControlsPage();
  setFamily(mysteryFamily());
  vi.stubGlobal('fetch', () => late.promise);
  startMysteries();
  serveWorker(ADMINISTRATOR_EMAIL);
  pageAction('openMysteries')();
  await settledAnswers();
  late.reject(new TypeError('The network is down.'));
  await settledAnswers();
  pageAction('openMysteries')();
  expect(controlsMatching('[data-tab]')).not.toHaveLength(0);
});

test('says when nothing is missing', async () => {
  const family = { ...mysteryFamily(), hypotheses: [], people: [] };
  showControlsPage();
  setFamily(family);
  serveWorker(RELATIVE_EMAIL);
  startMysteries();
  pageAction('openMysteries')();
  await settledAnswers();
  expect(bodyText()).toContain(mysteriesTexts.emptyMysteries);
});

test('stays closed after the close button, in the list and in a mystery', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  press('[data-element="mysteries-close"]');
  await settledAnswers();
  expect(controlOf('mysteries-modal').hidden).toBe(true);
  pageAction('openMysteries')('grandfather');
  press('[data-element="mysteries-close"]');
  await settledAnswers();
  expect(controlOf('mysteries-modal').hidden).toBe(true);
});

test('copies the prompt, or selects it when the browser refuses', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: copyText } });
  vi.stubGlobal('getSelection', () => ({ selectAllChildren }));
  copyText.mockResolvedValueOnce();
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather');
  press('[data-copy]');
  await settledAnswers();
  expect(copyText).toHaveBeenCalledWith(controlOf('agent-prompt').textContent);
  expect(showToast).toHaveBeenLastCalledWith(mysteriesTexts.copied);
  copyText.mockRejectedValueOnce(new DOMException('refused'));
  press('[data-copy]');
  await settledAnswers();
  expect(selectAllChildren).toHaveBeenCalledWith(controlOf('agent-prompt'));
  expect(showToast).toHaveBeenLastCalledWith(mysteriesTexts.copyFailed);
});

test('sends what was found and shows it as waiting', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  press(`[data-tab="${MysteryTab.WAITING}"]`);
  expect(bodyText()).toContain(mysteriesTexts.emptyWaiting);
  press(`[data-element="mysteries-body"] [data-tab="${MysteryTab.OPEN}"]`);
  press('[data-mystery-id="grandfather"]');
  press('[data-found]');
  await send('');
  expect(controlOf('find-hint').textContent).toBe(mysteriesTexts.findMissing);
  chooseFiles(new File(['text'], 'notes.txt', { type: 'text/plain' }));
  expect(controlOf('find-hint').textContent).toBe(wrongFileKindText('notes.txt'));
  chooseFiles(paper);
  expect(controlOf('find-file-names').textContent).toBe('paper.pdf');
  await send('book 7');
  expect(showToast).toHaveBeenLastCalledWith(mysteriesTexts.sent);
  expect(bodyText()).toContain('book 7');
  expect(bodyText()).toContain('paper.pdf');
  press('[data-back]');
  press(`[data-tab="${MysteryTab.WAITING}"]`);
  expect(controlsMatching('[data-mystery-id]')).toHaveLength(1);
  expect(bodyText()).toContain(mysteriesTexts.waitingCheck);
});

test('keeps what was found under an older name until the tree has it', async () => {
  const store = memoryStore();
  const find = { branchId: 'old-branch', createdAt: '2026-01-01T00:00:00Z', mensagem: 'book 7' };
  await store.put('research-find:old-branch:1:1', JSON.stringify(find));
  await openAs(ADMINISTRATOR_EMAIL, 'elder', { store });
  expect(bodyText()).toContain('book 7');
  const updates = [{ createdAt: FUTURE, id: 'news', personId: 'elder', title: 'News' }];
  await openAs(ADMINISTRATOR_EMAIL, 'elder', { family: { ...mysteryFamily(), updates }, store });
  expect(bodyText()).not.toContain('book 7');
});

test('goes back from the form and keeps it when the sending fails', async () => {
  await openAs(ADMINISTRATOR_EMAIL, 'grandfather');
  press('[data-found]');
  press('[data-cancel]');
  expect(controlsMatching('[data-element="find-form"]')).toHaveLength(0);
  press('[data-found]');
  serveWorker(RELATIVE_EMAIL);
  await send('book 7');
  expect(controlOf('find-hint').classList.contains('error')).toBe(true);
  expect(controlOf('find-note').value).toBe('book 7');
});

test('offers to try again when the finds do not come', async () => {
  const store = memoryStore();
  await openAs(ADMINISTRATOR_EMAIL, '', { store });
  press(`[data-tab="${MysteryTab.WAITING}"]`);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  pageAction('openMysteries')('grandfather');
  await settledAnswers();
  expect(controlsMatching('[data-retry]')).toHaveLength(1);
  serveWorker(ADMINISTRATOR_EMAIL);
  press('[data-retry]');
  await settledAnswers();
  expect(controlsMatching('[data-retry]')).toHaveLength(0);
});

test('keeps one kind of mystery and writes it into the address', async () => {
  await openAs(RELATIVE_EMAIL);
  const kind = controlOf('mystery-kind');
  kind.value = MysterySection.HYPOTHESES;
  kind.fire('change');
  expect(openWindows().get(WindowName.MYSTERIES)).toBe(MysterySection.HYPOTHESES);
  expect(controlsMatching('[data-mystery-id]').length).toBeLessThan(MYSTERY_COUNT);
  expect(bodyText()).not.toContain(sectionTexts.hypotheses);
  controlMatching('[data-mystery-id]').fire('click');
  press('[data-back]');
  expect(openWindows().get(WindowName.MYSTERIES)).toBe(MysterySection.HYPOTHESES);
});

test('opens one kind from the address and ignores a kind with nothing in it', async () => {
  await openAs(RELATIVE_EMAIL, MysterySection.PARENTS);
  expect(controlsMatching('.mystery-section')).toHaveLength(0);
  await openAs(RELATIVE_EMAIL, 'nothing');
  expect(controlsMatching('[data-mystery-id]')).toHaveLength(MYSTERY_COUNT);
});

type MysteriesLook = { family?: Family; store?: ReturnType<typeof memoryStore> };
