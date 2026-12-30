import { expect, test, vi } from 'vitest';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setFamily } from '#source/client/family/family-store';
import { startResearch } from '#source/client/research-panel/research-dialog';
import { ResearchTab } from '#source/client/research-panel/research-markup';
import { wrongFileKindText } from '#source/client/texts/forms-texts';
import { researchTexts } from '#source/client/texts/research-texts';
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
import { PAUSED_BRANCH_ID, SEARCHED_BRANCH_ID } from '#tests/support/research-file';
import { sampleFamily } from '#tests/support/sample-family';
import { ADMINISTRATOR_EMAIL, RELATIVE_EMAIL } from '#tests/support/worker-calls';

const copyText = vi.fn<(text: string) => Promise<void>>();
const paper = new File(['paper'], 'paper.pdf', { type: 'application/pdf' });
const selectAllChildren = vi.fn<(element: unknown) => void>();
const showToast = vi.fn<(text: string) => void>();

vi.mock(import('#data/research-panel.txt'), async () => {
  const { researchFile } = await import('#tests/support/research-file');
  return researchFile();
});

async function openAs(email: string, id = '', store = memoryStore()): Promise<void> {
  showControlsPage();
  showAddress('');
  setFamily(sampleFamily);
  viewState.rootId = 'child';
  serveWorker(email, store);
  registerPageActions({ showToast });
  startResearch();
  pageAction('openResearch')(id);
  await settledAnswers();
}

function bodyText(): string {
  return controlOf('research-body').textContent;
}

function press(selector: string): void {
  controlMatching(selector).fire('click');
}

function chooseFiles(...files: ReadonlyArray<File>): void {
  const field = controlOf('find-files');
  field.files = files;
  field.fire('change');
}

async function send(note: string): Promise<void> {
  controlOf('find-note').value = note;
  controlOf('find-form').requestSubmit();
  await settledAnswers();
}

test('closes for whoever is not an administrator', async () => {
  await openAs(RELATIVE_EMAIL);
  expect(controlOf('research-modal').hidden).toBe(true);
});

test('stays closed after the close button, in the list and in a branch', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  press('[data-element="research-close"]');
  await settledAnswers();
  expect(controlOf('research-modal').hidden).toBe(true);
  pageAction('openResearch')(SEARCHED_BRANCH_ID);
  press('[data-element="research-close"]');
  await settledAnswers();
  expect(controlOf('research-modal').hidden).toBe(true);
});

test('offers to try again when the role of the visitor does not come', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  vi.stubGlobal('fetch', () => Promise.reject(new TypeError('The network is down.')));
  pageAction('openResearch')('');
  await settledAnswers();
  expect(controlOf('research-modal').hidden).toBe(false);
  serveWorker(ADMINISTRATOR_EMAIL);
  press('[data-retry]');
  await settledAnswers();
  expect(controlsMatching('[data-branch-id]')).toHaveLength(1);
});

test('lists the branches by what is left to do', async () => {
  await openAs(ADMINISTRATOR_EMAIL);
  expect(controlsMatching('[data-branch-id]')).toHaveLength(1);
  press(`[data-tab="${ResearchTab.SENT}"]`);
  expect(bodyText()).toContain(researchTexts.noneSent);
  press(`[data-tab="${ResearchTab.PAUSED}"]`);
  press(`[data-branch-id="${PAUSED_BRANCH_ID}"]`);
  expect(bodyText()).toContain(researchTexts.situation);
  expect(controlsMatching('[data-copy]')).toHaveLength(0);
  press('[data-back]');
  expect(controlOf('research-head').textContent).toBe(researchTexts.title);
});

test('copies the request, or selects it when the browser refuses', async () => {
  vi.stubGlobal('navigator', { clipboard: { writeText: copyText } });
  vi.stubGlobal('getSelection', () => ({ selectAllChildren }));
  copyText.mockResolvedValueOnce();
  await openAs(ADMINISTRATOR_EMAIL, SEARCHED_BRANCH_ID);
  press('[data-copy]');
  await settledAnswers();
  expect(copyText).toHaveBeenCalledWith(controlOf('bot-request').textContent);
  expect(showToast).toHaveBeenLastCalledWith(researchTexts.copied);
  copyText.mockRejectedValueOnce(new DOMException('refused'));
  press('[data-copy]');
  await settledAnswers();
  expect(selectAllChildren).toHaveBeenCalledWith(controlOf('bot-request'));
  expect(showToast).toHaveBeenLastCalledWith(researchTexts.copyFailed);
});

test('sends what was found and shows it as waiting', async () => {
  await openAs(ADMINISTRATOR_EMAIL, SEARCHED_BRANCH_ID);
  press('[data-found]');
  await send('');
  expect(controlOf('find-hint').textContent).toBe(researchTexts.findMissing);
  chooseFiles(new File(['text'], 'notes.txt', { type: 'text/plain' }));
  expect(controlOf('find-hint').textContent).toBe(wrongFileKindText('notes.txt'));
  chooseFiles(paper);
  expect(controlOf('find-file-names').textContent).toBe('paper.pdf');
  await send('book 7');
  expect(showToast).toHaveBeenLastCalledWith(researchTexts.sent);
  expect(bodyText()).toContain('book 7');
  expect(bodyText()).toContain('paper.pdf');
  expect(controlsMatching('.find-steps [data-done="true"]')).toHaveLength(1);
  press('[data-back]');
  expect(bodyText()).toContain(researchTexts.waitingCheck);
});

test('goes back from the form and keeps it when the sending fails', async () => {
  await openAs(ADMINISTRATOR_EMAIL, SEARCHED_BRANCH_ID);
  press('[data-found]');
  press('[data-cancel]');
  expect(controlsMatching('[data-element="find-form"]')).toHaveLength(0);
  press('[data-found]');
  serveWorker(RELATIVE_EMAIL);
  await send('book 7');
  expect(controlOf('find-hint').classList.contains('error')).toBe(true);
  expect(controlOf('find-note').value).toBe('book 7');
});

test('offers to try again when the branches do not come', async () => {
  const store = memoryStore();
  vi.spyOn(store, 'list').mockRejectedValueOnce(new DOMException('down'));
  await openAs(ADMINISTRATOR_EMAIL, '', store);
  serveWorker(ADMINISTRATOR_EMAIL);
  press('[data-retry]');
  await settledAnswers();
  expect(controlsMatching('[data-branch-id]')).toHaveLength(1);
});
