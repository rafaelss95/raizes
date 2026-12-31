import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import type { FakePageLook } from '#tests/client/scenes/fakes/fake-page';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { TextPart } from '#source/client/family/document-text';
import { setFamily } from '#source/client/family/family-store';
import { startDocuments } from '#source/client/scenes/documents/document-dialog';
import { documentTexts } from '#source/client/texts/documents-texts';
import { anyValue, elementsLike } from '#tests/client/scenes/fakes/element-look';
import {
  pageElement,
  pageElementLike,
  pageElementsLike,
  passTime,
  pressKey,
  showFakePage,
} from '#tests/client/scenes/fakes/fake-page';
import { FakeSpeech } from '#tests/client/scenes/fakes/fake-speech';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const FRAME_TIME = 32;
const summaryListener = { data: { listen: 'summary' } };
const openCorrection = vi.fn<(value: string) => void>();

async function openPage(options: FakePageLook = {}): Promise<void> {
  showFakePage(options);
  registerPageActions({ openCorrection });
  startDocuments();
  pageAction('openDocument')('book');
  await passTime(1);
}

beforeEach(() => {
  setFamily({ ...sceneFamily, documents: [structuredClone(sampleDocument)] });
  setViewer(null);
});

afterEach(async () => {
  pressKey('Escape');
  await passTime(500);
  vi.clearAllMocks();
});

function pressTool(attribute: string, part: TextPart): void {
  pageElementLike({ attributes: { [attribute]: part }, inside: 'document-text' }).fire('click');
}

function spokenElements(): ReadonlyArray<FakeElement> {
  return pageElementsLike({ inside: 'document-text' }).filter(({ classList }) =>
    classList.contains('read-aloud'),
  );
}

test('reads a text aloud, follows the sentence, and stops with the page', async () => {
  const speech = new FakeSpeech();
  await openPage();
  await passTime(1000);
  pressTool('data-listen', TextPart.TRANSCRIPTION);
  expect(speech.texts).toStrictEqual(['First Gil & lineSecond line Vigario Sample']);
  await passTime(FRAME_TIME);
  expect(pageElement('document').classList.contains('finished')).toBe(true);
  expect(pageElement('voice-hint').textContent).toBe(documentTexts.literalVoice);
  expect(spokenElements()).toHaveLength(
    elementsLike({ data: { line: anyValue } }, pageElement('document-text')).length,
  );
  pressTool('data-listen', TextPart.TRANSCRIPTION);
  expect(speech.cancel).toHaveBeenCalledWith();
  pressTool('data-listen', TextPart.TRANSCRIPTION);
  pressKey('Escape');
  await passTime(500);
  expect(spokenElements()).toHaveLength(0);
  expect(pageElement('voice-hint').hidden).toBe(true);
});

test('offers to listen when the voices of the device arrive', async () => {
  const speech = new FakeSpeech();
  const { voices } = speech;
  speech.voices = [];
  await openPage();
  const tools = pageElement('summary-tools');
  expect(elementsLike(summaryListener, tools)).toHaveLength(0);
  speech.updateVoices(voices);
  expect(elementsLike(summaryListener, tools)).toHaveLength(1);
});

test('opens the correction of each text', async () => {
  await openPage();
  pressTool('data-correct', TextPart.SUMMARY);
  expect(openCorrection).toHaveBeenCalledExactlyOnceWith('book,summary');
});
