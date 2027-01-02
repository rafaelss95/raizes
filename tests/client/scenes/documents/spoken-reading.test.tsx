import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { StorageKey } from '#source/client/app/browser-storage';
import { registerPageActions } from '#source/client/app/page-actions';
import { setViewer } from '#source/client/app/viewer';
import { TextPart } from '#source/client/family/document-text';
import { ReadingSpeed, speedRate } from '#source/client/scenes/documents/reading-speed';
import { VoiceState } from '#source/client/scenes/documents/reading-voice';
import {
  correctText,
  documentTexts,
  speedText,
  textTabName,
} from '#source/client/texts/documents-texts';
import { voiceButtonText, voiceNotice, voiceToolText } from '#source/client/texts/voice-texts';
import { FakeSpeech } from '#tests/client/scenes/fakes/fake-speech';
import {
  linesWith,
  openReader,
  passTime,
  pressKey,
  pressPart,
  reader,
  showReaderPage,
} from '#tests/client/scenes/fakes/reader-page';
import { settledAtOnce } from '#tests/client/windows/screen-page';
import { sampleDocument } from '#tests/support/scene-family';

const FRAME_TIME = 32;
const LINE_COUNT = 3;
const LONG_TIME = 10_000;
const openCorrection = vi.fn<(value: string) => void>();

async function endsWithVoice(speech: FakeSpeech): Promise<boolean> {
  const isWaiting = linesWith('line-read').length === LINE_COUNT && !reader.isFinished;
  settledAtOnce(() => speech.fireLast('end'));
  await passTime(LONG_TIME);
  return isWaiting && reader.isFinished;
}

async function listenEarly(): Promise<FakeSpeech> {
  const speech = new FakeSpeech();
  showReaderPage();
  await openReader(sampleDocument);
  await passTime(1000);
  pressPart('listen');
  return speech;
}

function pressTool(name: string): void {
  fireEvent.click(screen.getByRole('button', { name }));
}

function spokenPart(): TextPart | undefined {
  return Object.values(TextPart).find(
    (part) =>
      screen.queryByRole('button', { name: voiceToolText(VoiceState.SPEAKING, part) }) != null,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  setViewer(null);
  registerPageActions({ openCorrection });
});

afterEach(async () => {
  await pressKey('Escape');
});

test('reads a finished text aloud, follows the sentence, and stops with the page', async () => {
  const speech = new FakeSpeech();
  showReaderPage({ isMotionReduced: true });
  await openReader(sampleDocument);
  await passTime(1000);
  pressTool(voiceToolText(VoiceState.SILENT, TextPart.TRANSCRIPTION));
  expect(speech.texts).toStrictEqual(['First Gil & lineSecond line Vigario Sample']);
  await passTime(FRAME_TIME);
  expect(reader.isFinished).toBe(true);
  expect(screen.getByTestId('voice-hint')).toHaveTextContent(documentTexts.literalVoice);
  expect(linesWith('read-aloud')).toHaveLength(LINE_COUNT);
  pressTool(voiceToolText(VoiceState.SPEAKING, TextPart.TRANSCRIPTION));
  expect(speech.cancel).toHaveBeenCalledWith();
  pressTool(voiceToolText(VoiceState.PAUSED, TextPart.TRANSCRIPTION));
  speech.cancel.mockClear();
  await pressKey('Escape');
  expect(speech.cancel).toHaveBeenCalledWith();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('keeps the reading beside the voice, pauses both, and ends with it', async () => {
  const speech = await listenEarly();
  const listen = screen.getByTestId('listen');
  expect(listen).toHaveTextContent(voiceButtonText(VoiceState.SPEAKING));
  settledAtOnce(() => speech.fireLast('boundary', { charIndex: 0 }));
  await passTime(LONG_TIME);
  expect(linesWith('line-read')).toHaveLength(1);
  settledAtOnce(() => speech.fireLast('boundary', { charIndex: 40 }));
  pressPart('listen');
  await passTime(LONG_TIME);
  expect(linesWith('line-read')).toHaveLength(1);
  expect(listen).toHaveTextContent(voiceButtonText(VoiceState.PAUSED));
  pressPart('listen');
  await passTime(LONG_TIME);
  await expect(endsWithVoice(speech)).resolves.toBe(true);
});

test('waits at the end of the phrase for a voice that does not tell its words', async () => {
  const speech = await listenEarly();
  await passTime(LONG_TIME * 2);
  await expect(endsWithVoice(speech)).resolves.toBe(true);
  pressPart('listen');
  await passTime(FRAME_TIME);
  expect(reader.isFinished).toBe(false);
});

test('starts the voice at the line of the reading', async () => {
  const speech = new FakeSpeech();
  showReaderPage();
  await openReader(sampleDocument);
  await passTime(5500);
  pressPart('listen');
  expect(speech.texts).toStrictEqual(['Second line Vigario Sample']);
});

test('reads the text on the screen when another tab is chosen', async () => {
  const todayText = { sentences: [{ places: [], text: 'Today text.' }] };
  expect.assert(new FakeSpeech().voices.length > 0);
  showReaderPage();
  await openReader({ ...sampleDocument, todayText });
  await passTime(1000);
  pressTool(textTabName(TextPart.TODAY));
  pressPart('listen');
  expect(spokenPart()).toBe(TextPart.TODAY);
  expect(screen.getByText('Today text.')).toHaveClass('read-aloud');
  pressTool(voiceToolText(VoiceState.SILENT, TextPart.SUMMARY));
  expect(spokenPart()).toBe(TextPart.SUMMARY);
});

test('reads the summary of a document without a transcription', async () => {
  expect.assert(new FakeSpeech().voices.length > 0);
  showReaderPage();
  await openReader({ ...sampleDocument, passages: [] });
  pressPart('listen');
  expect(spokenPart()).toBe(TextPart.SUMMARY);
});

test('silences the voice when the reading is skipped', async () => {
  const speech = await listenEarly();
  pressPart('go-on');
  expect(speech.cancel).toHaveBeenCalledOnce();
  await passTime(1000);
  expect(reader.isFinished).toBe(true);
});

test.each([
  { isFinishedInTime: false, speed: ReadingSpeed.HALF },
  { isFinishedInTime: true, speed: ReadingSpeed.DOUBLE },
])('reads and speaks at $speed and remembers it', async ({ isFinishedInTime, speed }) => {
  const speech = new FakeSpeech();
  showReaderPage();
  await openReader(sampleDocument);
  const name = speedText(speedRate(speed));
  pressTool(name);
  expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
  expect(localStorage.getItem(StorageKey.READING_SPEED)).toBe(speed);
  await passTime(LONG_TIME);
  expect(reader.isFinished).toBe(isFinishedInTime);
  pressPart('listen');
  expect(speech.spoken.at(-1)?.rate).toBe(Number(speed));
});

test('tells that the device has no voice until one arrives', async () => {
  const speech = new FakeSpeech();
  const { voices } = speech;
  speech.voices = [];
  showReaderPage();
  await openReader(sampleDocument);
  await passTime(1000);
  pressPart('listen');
  const notice = screen.getByTestId('voice-notice');
  expect(notice).toHaveTextContent(voiceNotice(VoiceState.MISSING));
  await passTime(FRAME_TIME);
  expect(reader.isFinished).toBe(false);
  settledAtOnce(() => speech.updateVoices(voices));
  expect(notice).toBeEmptyDOMElement();
  pressPart('listen');
  expect(speech.texts).toHaveLength(1);
});

test('shows the steps for a silent iPhone after a touch, until they are folded', async () => {
  const speech = new FakeSpeech();
  showReaderPage();
  await openReader(sampleDocument);
  pressPart('listen');
  expect(screen.queryByTestId('voice-help')).not.toBeInTheDocument();
  vi.stubGlobal('navigator', { maxTouchPoints: 5, vendor: 'Apple Computer, Inc.' });
  pressPart('listen');
  const help = screen.getByTestId<HTMLDetailsElement>('voice-help');
  expect(help).toHaveAttribute('open');
  help.open = false;
  fireEvent(help, new Event('toggle'));
  expect(localStorage.getItem(StorageKey.VOICE_HELP)).toBe('closed');
  speech.isAnswering = false;
  pressPart('listen');
  await passTime(LONG_TIME);
  expect(screen.getByTestId('voice-help')).toHaveAttribute('open');
});

test('opens the correction of each text', async () => {
  showReaderPage();
  await openReader(sampleDocument);
  pressTool(correctText(TextPart.SUMMARY, false));
  expect(openCorrection).toHaveBeenCalledExactlyOnceWith('book,summary');
});
