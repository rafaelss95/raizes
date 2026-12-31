import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { deviceVoice, ReadingVoice } from '#source/client/scenes/documents/reading-voice';
import { FakeSpeech } from '#tests/client/scenes/fakes/fake-speech';

const phrases = ['One.', 'Two.'].map((text) => ({ elements: [], text }));
const shown = vi.fn<() => void>();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function startVoice(): StartedVoice {
  return { speech: new FakeSpeech(), voice: new ReadingVoice(shown) };
}

test('prefers a voice of Brazil that lives in the device', () => {
  const speech = new FakeSpeech();
  expect(deviceVoice()).toStrictEqual({ lang: 'pt-BR', localService: true });
  speech.voices = [{ lang: 'pt-PT', localService: true }];
  expect(deviceVoice()).toStrictEqual({ lang: 'pt-PT', localService: true });
  speech.voices = [{ lang: 'pt-BR', localService: false }];
  expect(deviceVoice()).toBeNull();
  vi.unstubAllGlobals();
  expect(deviceVoice()).toBeNull();
});

test('reads one phrase after the other to the end', () => {
  const { speech, voice } = startVoice();
  voice.start(phrases);
  expect(voice.phrase?.text).toBe('One.');
  speech.fireLast('end');
  expect(voice.phrase?.text).toBe('Two.');
  speech.fireLast('end');
  expect(voice.phrase).toBeNull();
  expect(voice.isSpeaking).toBe(false);
  expect(speech.texts).toStrictEqual(['One.', 'Two.']);
});

test('goes on from the phrase where it stopped', () => {
  const { speech, voice } = startVoice();
  voice.start(phrases);
  speech.fireLast('end');
  voice.pause();
  speech.fireLast('end');
  expect(voice.isSpeaking).toBe(false);
  expect(voice.phrase?.text).toBe('Two.');
  voice.resume();
  expect(speech.texts).toStrictEqual(['One.', 'Two.', 'Two.']);
});

test('stops when the device fails or the voice leaves', () => {
  const { speech, voice } = startVoice();
  voice.start(phrases);
  speech.fireLast('error');
  expect(voice.phrase).toBeNull();
  speech.voices = [];
  voice.start(phrases);
  expect(voice.isSpeaking).toBe(false);
  expect(speech.texts).toStrictEqual(['One.']);
});

type StartedVoice = { speech: FakeSpeech; voice: ReadingVoice };
