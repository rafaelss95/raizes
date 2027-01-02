import type { TextPlace } from '#source/client/family/family-types';
import { noop } from '#source/client/design-system/noop';

const ANSWER_LIMIT_IN_MILLISECONDS = 6000;
const APPLE_VENDOR = 'Apple Computer, Inc.';
const BRAZILIAN_PATTERN = /^pt[-_]BR/iu;
const LANGUAGE = 'pt-BR';
const PORTUGUESE_PATTERN = /^pt\b/iu;

export enum VoiceState {
  FAILED = 'failed',
  MISSING = 'missing',
  PAUSED = 'paused',
  SILENT = 'silent',
  SPEAKING = 'speaking',
}

export class ReadingVoice {
  #index = 0;
  readonly #onChange: () => void;
  readonly #onWord: () => void;
  #phrases: ReadonlyArray<SpokenPhrase> = [];
  #rate = 1;
  #spokenLength: number | null = null;
  #state = VoiceState.SILENT;
  #turn = 0;

  constructor({ onChange, onWord }: VoiceListeners) {
    this.#onChange = onChange;
    this.#onWord = onWord;
  }

  get phrase(): SpokenPhrase | null {
    return this.#phrases[this.#index] ?? null;
  }

  get spokenShare(): number | null {
    const { phrase } = this;
    return phrase == null || this.#spokenLength == null
      ? null
      : this.#spokenLength / phrase.text.length;
  }

  get state(): VoiceState {
    return this.#state;
  }

  changeRate(rate: number): void {
    this.#rate = rate;
    switch (this.#state) {
      case VoiceState.FAILED:
      case VoiceState.MISSING:
      case VoiceState.PAUSED:
      case VoiceState.SILENT:
        break;
      case VoiceState.SPEAKING:
        this.resume();
        break;
    }
  }

  pause(): void {
    this.#silence(VoiceState.PAUSED);
    this.#onChange();
  }

  resume(): void {
    this.#silence(VoiceState.PAUSED);
    this.#speak();
    this.#onChange();
  }

  start(phrases: ReadonlyArray<SpokenPhrase>): void {
    this.#index = 0;
    this.#phrases = phrases;
    this.#spokenLength = null;
    this.resume();
  }

  stop(): void {
    this.#end(VoiceState.SILENT);
    this.#onChange();
  }

  #end(state: VoiceState): void {
    this.#silence(state);
    this.#phrases = [];
    this.#spokenLength = null;
  }

  #silence(state: VoiceState): void {
    this.#turn += 1;
    switch (this.#state) {
      case VoiceState.FAILED:
      case VoiceState.MISSING:
      case VoiceState.PAUSED:
      case VoiceState.SILENT:
        break;
      case VoiceState.SPEAKING:
        speechSynthesis.cancel();
        break;
    }
    this.#state = state;
  }

  #speak(): void {
    const { phrase } = this;
    if (phrase == null || !canSpeak()) {
      this.#end(phrase == null ? VoiceState.SILENT : VoiceState.MISSING);
      return;
    }
    const start = this.#spokenLength ?? 0;
    const turn = this.#turn;
    const utterance = new SpeechSynthesisUtterance(phrase.text.slice(start));
    Object.assign(utterance, { lang: LANGUAGE, rate: this.#rate, voice: deviceVoice() });
    const answerLimit = setTimeout(() => {
      if (turn === this.#turn) {
        this.#end(VoiceState.MISSING);
        this.#onChange();
      }
    }, ANSWER_LIMIT_IN_MILLISECONDS);
    for (const type of ['start', 'boundary', 'end', 'error'] as const) {
      utterance.addEventListener(type, () => clearTimeout(answerLimit));
    }
    utterance.addEventListener('boundary', ({ charIndex }) => {
      if (turn === this.#turn) {
        this.#spokenLength = start + charIndex;
        this.#onWord();
      }
    });
    utterance.addEventListener('end', () => {
      if (turn === this.#turn) {
        this.#index += 1;
        this.#spokenLength = null;
        this.#speak();
        this.#onChange();
      }
    });
    utterance.addEventListener('error', () => {
      if (turn === this.#turn) {
        this.#end(VoiceState.FAILED);
        this.#onChange();
      }
    });
    this.#state = VoiceState.SPEAKING;
    speechSynthesis.speak(utterance);
  }
}

export function canSpeak(): boolean {
  return 'speechSynthesis' in globalThis && (isVoiceChosenBySystem() || deviceVoice() != null);
}

export function isVoiceChosenBySystem(): boolean {
  return navigator.vendor === APPLE_VENDOR;
}

export function watchVoices(onChange: () => void): () => void {
  if (!('speechSynthesis' in globalThis)) {
    return noop;
  }
  const voices = speechSynthesis;
  voices.addEventListener?.('voiceschanged', onChange);
  deviceVoice();
  return (): void => voices.removeEventListener?.('voiceschanged', onChange);
}

function deviceVoice(): SpeechSynthesisVoice | null {
  if (isVoiceChosenBySystem()) {
    return null;
  }
  const voices = speechSynthesis
    .getVoices()
    .filter(({ lang, localService }) => localService && PORTUGUESE_PATTERN.test(lang));
  const [first = null] = voices;
  return voices.find(({ lang }) => BRAZILIAN_PATTERN.test(lang)) ?? first;
}

export type SpokenPhrase = {
  firstItem: number;
  itemCount: number;
  places: ReadonlyArray<TextPlace>;
  text: string;
};

type VoiceListeners = { onChange: () => void; onWord: () => void };
