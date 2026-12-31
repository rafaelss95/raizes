const BRAZILIAN_PATTERN = /^pt[-_]BR/iu;
const LANGUAGE = 'pt-BR';
const PORTUGUESE_PATTERN = /^pt\b/iu;

export class ReadingVoice {
  #index = 0;
  #isSpeaking = false;
  readonly #onChange: () => void;
  #phrases: ReadonlyArray<SpokenPhrase> = [];
  #turn = 0;

  constructor(onChange: () => void) {
    this.#onChange = onChange;
  }

  get isSpeaking(): boolean {
    return this.#isSpeaking;
  }

  get phrase(): SpokenPhrase | null {
    return this.#phrases[this.#index] ?? null;
  }

  pause(): void {
    this.#silence();
    this.#onChange();
  }

  resume(): void {
    this.#silence();
    this.#speak();
    this.#onChange();
  }

  start(phrases: ReadonlyArray<SpokenPhrase>): void {
    this.#index = 0;
    this.#phrases = phrases;
    this.resume();
  }

  stop(): void {
    if (this.#phrases.length === 0) {
      return;
    }
    this.#phrases = [];
    this.pause();
  }

  #silence(): void {
    this.#turn += 1;
    this.#isSpeaking = false;
    speechSynthesis.cancel();
  }

  #speak(): void {
    const { phrase } = this;
    const voice = deviceVoice();
    if (phrase == null || voice == null) {
      this.#phrases = [];
      this.#isSpeaking = false;
      return;
    }
    const turn = this.#turn;
    const utterance = new SpeechSynthesisUtterance(phrase.text);
    Object.assign(utterance, { lang: LANGUAGE, voice });
    utterance.addEventListener('end', () => {
      if (turn === this.#turn) {
        this.#index += 1;
        this.#speak();
        this.#onChange();
      }
    });
    utterance.addEventListener('error', () => {
      if (turn === this.#turn) {
        this.stop();
      }
    });
    this.#isSpeaking = true;
    speechSynthesis.speak(utterance);
  }
}

export function deviceVoice(): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in globalThis)) {
    return null;
  }
  const voices = speechSynthesis
    .getVoices()
    .filter(({ lang, localService }) => localService && PORTUGUESE_PATTERN.test(lang));
  const [first = null] = voices;
  return voices.find(({ lang }) => BRAZILIAN_PATTERN.test(lang)) ?? first;
}

export function watchVoices(onChange: () => void): void {
  if ('speechSynthesis' in globalThis) {
    speechSynthesis.addEventListener?.('voiceschanged', onChange);
  }
}

export type SpokenPhrase = { elements: ReadonlyArray<Element>; text: string };
