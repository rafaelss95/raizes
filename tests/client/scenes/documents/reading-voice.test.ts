import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { canSpeak, ReadingVoice, VoiceState } from '#source/client/scenes/documents/reading-voice';
import { FakeSpeech } from '#tests/client/scenes/fakes/fake-speech';

const LONG_TIME = 10_000;
const phrases = ['One.', 'Two.'].map((text) => ({
  firstItem: 0,
  itemCount: 1,
  places: [],
  text,
}));
const onChange = vi.fn<() => void>();
const onWord = vi.fn<() => void>();

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function startVoice(): StartedVoice {
  return {
    speech: new FakeSpeech(),
    voice: new ReadingVoice({ onChange, onWord }),
  };
}

test('prefers a voice of Brazil that lives in the device', () => {
  const { speech, voice } = startVoice();
  voice.start(phrases);
  expect(speech.spoken.at(-1)?.voice).toStrictEqual({
    lang: 'pt-BR',
    localService: true,
  });
  speech.voices = [{ lang: 'pt-PT', localService: true }];
  voice.start(phrases);
  expect(speech.spoken.at(-1)?.voice).toStrictEqual({
    lang: 'pt-PT',
    localService: true,
  });
  speech.voices = [{ lang: 'pt-BR', localService: false }];
  expect(canSpeak()).toBe(false);
  vi.unstubAllGlobals();
  expect(canSpeak()).toBe(false);
});

test('lets an iPhone choose the voice while its list is still empty', () => {
  const { speech, voice } = startVoice();
  vi.stubGlobal('navigator', { vendor: 'Apple Computer, Inc.' });
  speech.voices = [];
  voice.start(phrases);
  expect(voice.state).toBe(VoiceState.SPEAKING);
  expect(speech.spoken).toMatchObject([{ lang: 'pt-BR', voice: null }]);
});

test('tells when no voice answers in time', () => {
  vi.useFakeTimers();
  const { speech, voice } = startVoice();
  voice.start(phrases);
  vi.advanceTimersByTime(LONG_TIME);
  expect(voice.state).toBe(VoiceState.SPEAKING);
  speech.isAnswering = false;
  voice.start(phrases);
  voice.pause();
  vi.advanceTimersByTime(LONG_TIME);
  expect(voice.state).toBe(VoiceState.PAUSED);
  voice.resume();
  vi.advanceTimersByTime(LONG_TIME);
  expect(voice.state).toBe(VoiceState.MISSING);
  expect(voice.phrase).toBeNull();
});

test('reads one phrase after the other to the end', () => {
  const { speech, voice } = startVoice();
  voice.start(phrases);
  expect(voice.phrase?.text).toBe('One.');
  speech.fireLast('end');
  expect(voice.phrase?.text).toBe('Two.');
  speech.fireLast('end');
  expect(voice.phrase).toBeNull();
  expect(voice.state).toBe(VoiceState.SILENT);
  expect(speech.texts).toStrictEqual(['One.', 'Two.']);
});

test('goes on from the phrase where it stopped', () => {
  const { speech, voice } = startVoice();
  voice.start(phrases);
  speech.fireLast('end');
  voice.pause();
  speech.fireLast('end');
  expect(voice.state).toBe(VoiceState.PAUSED);
  expect(voice.phrase?.text).toBe('Two.');
  voice.resume();
  expect(speech.texts).toStrictEqual(['One.', 'Two.', 'Two.']);
});

test('stops when the device fails or the voice leaves', () => {
  const { speech, voice } = startVoice();
  voice.start(phrases);
  speech.fireLast('error');
  expect(voice.state).toBe(VoiceState.FAILED);
  expect(voice.phrase).toBeNull();
  speech.voices = [];
  voice.start(phrases);
  expect(voice.state).toBe(VoiceState.MISSING);
  expect(speech.texts).toStrictEqual(['One.']);
});

test('goes on from the word it reached, at the chosen speed', () => {
  const { speech, voice } = startVoice();
  voice.start([{ firstItem: 0, itemCount: 1, places: [], text: 'One two.' }]);
  expect(voice.spokenShare).toBeNull();
  speech.fireLast('boundary', { charIndex: 4 });
  expect(onWord).toHaveBeenCalledOnce();
  expect(voice.spokenShare).toBe(0.5);
  voice.changeRate(2);
  expect(speech.texts).toStrictEqual(['One two.', 'two.']);
  expect(speech.spoken.map(({ rate }) => rate)).toStrictEqual([1, 2]);
  const [first] = speech.spoken;
  first?.fire('boundary', { charIndex: 0 });
  expect(voice.spokenShare).toBe(0.5);
  voice.pause();
  voice.changeRate(1);
  expect(voice.state).toBe(VoiceState.PAUSED);
});

type StartedVoice = { speech: FakeSpeech; voice: ReadingVoice };
