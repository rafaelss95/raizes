import { beforeEach, expect, test, vi } from 'vitest';
import { pageAction } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { personOf } from '#source/client/family/family-store';
import { DossierFormat } from '#source/client/scenes/dossier/dossier-files';
import { DossierReach } from '#source/client/scenes/dossier/dossier-people';
import {
  dossierFileName,
  dossierTexts,
  readyWithMissingText,
} from '#source/client/texts/dossier-texts';
import { openWholePage } from '#tests/client/app/fakes/whole-page';
import {
  controlLike,
  controlOf,
  controlsLike,
  press,
} from '#tests/client/controls/fakes/controls-page';
import { sceneFamily } from '#tests/support/scene-family';

const fetchFile = vi.fn<(address: string) => Promise<Response>>();
const createZip = { data: { format: DossierFormat.ZIP } };
const reaches = { inside: 'dossier-choices', tag: 'input' };
const dossier = { attributes: { 'aria-labelledby': 'dossier-title' }, tag: 'dialog' };

function stageOf(format: DossierFormat): string | undefined {
  return controlOf(`dossier-${format}-card`).dataset.stage;
}

function answerPicture(): Promise<Response> {
  return Promise.resolve(new Response('picture'));
}

async function waitForStage(stage: string): Promise<void> {
  await vi.waitFor(() => {
    vi.advanceTimersByTime(1);
    expect(stageOf(DossierFormat.ZIP)).toBe(stage);
  });
}

beforeEach(() => {
  openWholePage({ family: sceneFamily });
  setViewer('child');
  vi.stubGlobal('fetch', fetchFile);
  fetchFile.mockReset();
  fetchFile.mockImplementation(answerPicture);
});

test('keeps the file ready to save and forgets it with another choice', async () => {
  pageAction('openDossier')('grandfather');
  press(createZip);
  expect(stageOf(DossierFormat.ZIP)).toBe('working');
  await waitForStage('ready');
  const save = controlOf('dossier-zip-save');
  expect(save.hidden).toBe(false);
  expect(Reflect.get(save, 'download')).toBe(
    dossierFileName(personOf('grandfather').name, DossierFormat.ZIP),
  );
  expect(controlOf('dossier-zip-status').textContent).toBe(readyWithMissingText(0));
  const path = controlLike({ ...reaches, attributes: { value: DossierReach.PATH } });
  path.fire('change');
  expect(stageOf(DossierFormat.ZIP)).toBe('waiting');
  expect(save.hidden).toBe(true);
});

test('offers to try again when no picture opens', async () => {
  fetchFile.mockRejectedValue(new TypeError('Offline.'));
  pageAction('openDossier')('grandfather');
  press(createZip);
  await waitForStage('failed');
  expect(controlOf('dossier-zip-status').textContent).toBe(dossierTexts.failure);
  expect(controlOf('dossier-zip-create').textContent).toBe(dossierTexts.retry);
});

test('stops the file when the window closes', async () => {
  pageAction('openDossier')('grandfather');
  const card = controlOf('dossier-zip-card');
  press(createZip);
  press({ inside: dossier, part: 'close' });
  await vi.advanceTimersByTimeAsync(100);
  expect(controlsLike(dossier)).toHaveLength(0);
  expect(card.dataset.stage).toBe('working');
});

test('has no pictures for a person without documents', () => {
  pageAction('openDossier')('unknown');
  const person = controlOf('dossier-person');
  expect(person.value).toBe('child');
  expect(controlOf('dossier-zip-create').disabled).toBe(true);
  expect(controlOf('dossier-zip-status').textContent).toBe(dossierTexts.withoutDocuments);
  person.value = 'grandfather';
  person.fire('change');
  expect(controlOf('dossier-zip-create').disabled).toBe(false);
});
