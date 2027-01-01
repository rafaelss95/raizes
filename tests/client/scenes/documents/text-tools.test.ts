import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { FakeElement } from '#tests/client/scenes/fakes/fake-element';
import type { FakePageLook } from '#tests/client/scenes/fakes/fake-page';
import { StorageKey } from '#source/client/app/browser-storage';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { TextPart } from '#source/client/family/document-text';
import { setFamily } from '#source/client/family/family-store';
import { startDocuments } from '#source/client/scenes/documents/document-window';
import { ReadingSpeed } from '#source/client/scenes/documents/reading-speed';
import { VoiceState } from '#source/client/scenes/documents/reading-voice';
import { documentTexts } from '#source/client/texts/documents-texts';
import { voiceButtonText, voiceNotice, voiceToolText } from '#source/client/texts/voice-texts';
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
const LINE_COUNT = 3;
const LONG_TIME = 10_000;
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
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function pressTool(attribute: string, part: TextPart): void {
  pageElementLike({ attributes: { [attribute]: part }, inside: 'document-text' }).fire('click');
}

function spokenElements(): ReadonlyArray<FakeElement> {
  return pageElementsLike({ inside: 'document-text' }).filter(({ classList }) =>
    classList.contains('read-aloud'),
  );
}

function isFinished(): boolean {
  return pageElement('document').classList.contains('finished');
}

function pressListen(): void {
  pageElement('reading-listen').fire('click');
}

function readLines(): number {
  return elementsLike({ data: { line: anyValue } }, pageElement('document-text')).filter(
    ({ classList }) => classList.contains('line-read'),
  ).length;
}

test('reads a finished text aloud, follows the sentence, and stops with the page', async () => {
  const speech = new FakeSpeech();
  await openPage({ isMotionReduced: true });
  await passTime(1000);
  pressTool('data-listen', TextPart.TRANSCRIPTION);
  expect(speech.texts).toStrictEqual(['First Gil & lineSecond line Vigario Sample']);
  await passTime(FRAME_TIME);
  expect(isFinished()).toBe(true);
  expect(pageElement('voice-hint').textContent).toBe(documentTexts.literalVoice);
  expect(spokenElements()).toHaveLength(LINE_COUNT);
  pressTool('data-listen', TextPart.TRANSCRIPTION);
  expect(speech.cancel).toHaveBeenCalledWith();
  pressTool('data-listen', TextPart.TRANSCRIPTION);
  pressKey('Escape');
  await passTime(500);
  expect(spokenElements()).toHaveLength(0);
  expect(pageElement('voice-hint').hidden).toBe(true);
});

async function endsWithVoice(speech: FakeSpeech): Promise<boolean> {
  const isWaiting = readLines() === LINE_COUNT && !isFinished();
  speech.fireLast('end');
  await passTime(LONG_TIME);
  return isWaiting && isFinished();
}

async function listenEarly(): Promise<FakeSpeech> {
  const speech = new FakeSpeech();
  await openPage();
  await passTime(1000);
  pressListen();
  return speech;
}

test('keeps the reading beside the voice, pauses both, and ends with it', async () => {
  const speech = await listenEarly();
  expect(pageElement('reading-listen').textContent).toBe(voiceButtonText(VoiceState.SPEAKING));
  speech.fireLast('boundary', { charIndex: 0 });
  await passTime(LONG_TIME);
  expect(readLines()).toBe(1);
  speech.fireLast('boundary', { charIndex: 40 });
  pressListen();
  await passTime(LONG_TIME);
  expect(readLines()).toBe(1);
  expect(pageElement('reading-listen').textContent).toBe(voiceButtonText(VoiceState.PAUSED));
  pressListen();
  await passTime(LONG_TIME);
  await expect(endsWithVoice(speech)).resolves.toBe(true);
});

test('waits at the end of the phrase for a voice that does not tell its words', async () => {
  const speech = await listenEarly();
  await passTime(LONG_TIME * 2);
  await expect(endsWithVoice(speech)).resolves.toBe(true);
  pressListen();
  await passTime(FRAME_TIME);
  expect(isFinished()).toBe(false);
});

test('starts the voice at the line of the reading', async () => {
  const speech = new FakeSpeech();
  await openPage();
  await passTime(5500);
  pressListen();
  expect(speech.texts).toStrictEqual(['Second line Vigario Sample']);
});

function spokenPart(): TextPart | undefined {
  return Object.values(TextPart).find(
    (part) =>
      pageElementLike({ data: { listen: part } }).getAttribute('aria-label') ===
      voiceToolText(VoiceState.SPEAKING, part),
  );
}

test('reads the text on the screen when another tab is chosen', async () => {
  const todayText = { sentences: [{ places: [], text: 'Today text.' }] };
  setFamily({ ...sceneFamily, documents: [{ ...sampleDocument, todayText }] });
  expect.assert(new FakeSpeech().voices.length > 0);
  await openPage();
  await passTime(1000);
  pageElementLike({ data: { textTab: TextPart.TODAY } }).fire('click');
  pressListen();
  expect(spokenPart()).toBe(TextPart.TODAY);
  pressTool('data-listen', TextPart.SUMMARY);
  expect(spokenPart()).toBe(TextPart.SUMMARY);
});

test('reads the summary of a document without a transcription', async () => {
  setFamily({ ...sceneFamily, documents: [{ ...sampleDocument, passages: [] }] });
  expect.assert(new FakeSpeech().voices.length > 0);
  await openPage();
  pageElement('reading-speeds').fire('click');
  pressListen();
  expect(spokenPart()).toBe(TextPart.SUMMARY);
});

test('silences the voice when the reading is skipped', async () => {
  const speech = await listenEarly();
  pageElement('document-skip').fire('click');
  expect(speech.cancel).toHaveBeenCalledOnce();
  await passTime(1000);
  expect(isFinished()).toBe(true);
});

test.each([
  { isFinishedInTime: false, speed: ReadingSpeed.HALF },
  { isFinishedInTime: true, speed: ReadingSpeed.DOUBLE },
])('reads and speaks at $speed and remembers it', async ({ isFinishedInTime, speed }) => {
  const speech = new FakeSpeech();
  await openPage();
  const storeItem = vi.fn<(key: string, text: string) => void>();
  vi.stubGlobal('localStorage', { getItem: (): null => null, setItem: storeItem });
  const button = pageElementLike({ data: { speed } });
  button.fire('click');
  expect(button.getAttribute('aria-pressed')).toBe('true');
  expect(storeItem).toHaveBeenCalledWith(StorageKey.READING_SPEED, speed);
  await passTime(LONG_TIME);
  expect(isFinished()).toBe(isFinishedInTime);
  pressListen();
  expect(speech.spoken.at(-1)?.rate).toBe(Number(speed));
});

test('tells that the device has no voice until one arrives', async () => {
  const speech = new FakeSpeech();
  const { voices } = speech;
  speech.voices = [];
  await openPage();
  await passTime(1000);
  pressListen();
  expect(pageElement('voice-notice').textContent).toBe(voiceNotice(VoiceState.MISSING));
  await passTime(FRAME_TIME);
  expect(isFinished()).toBe(false);
  speech.updateVoices(voices);
  expect(pageElement('voice-notice').textContent).toBe('');
  pressListen();
  expect(speech.texts).toHaveLength(1);
});

test('shows the steps for a silent iPhone after a touch, until they are folded', async () => {
  const speech = new FakeSpeech();
  await openPage();
  const help = pageElement('voice-help');
  pressListen();
  expect(help.hidden).toBe(true);
  vi.stubGlobal('navigator', { maxTouchPoints: 5, vendor: 'Apple Computer, Inc.' });
  pressListen();
  expect(help.hidden).toBe(false);
  expect(help.hasAttribute('open')).toBe(true);
  const storeItem = vi.fn<(key: string, text: string) => void>();
  vi.stubGlobal('localStorage', { removeItem: vi.fn<() => void>(), setItem: storeItem });
  help.removeAttribute('open');
  help.fire('toggle');
  expect(storeItem).toHaveBeenCalledExactlyOnceWith(StorageKey.VOICE_HELP, 'closed');
  speech.isAnswering = false;
  pressListen();
  await passTime(LONG_TIME);
  expect(help.hasAttribute('open')).toBe(true);
  help.fire('toggle');
  expect(storeItem).toHaveBeenCalledOnce();
});

test('opens the correction of each text', async () => {
  await openPage();
  pressTool('data-correct', TextPart.SUMMARY);
  expect(openCorrection).toHaveBeenCalledExactlyOnceWith('book,summary');
});
