import { vi } from 'vitest';
import type { FakeListener } from '#tests/client/scenes/fakes/fake-element';
import { FakeUtterance } from '#tests/client/scenes/fakes/fake-utterance';

const deviceVoices = [
  { lang: 'en-US', localService: true },
  { lang: 'pt-PT', localService: true },
  { lang: 'pt-BR', localService: false },
  { lang: 'pt-BR', localService: true },
] as const;

export class FakeSpeech {
  readonly cancel = vi.fn<() => void>();
  readonly spoken: FakeUtterance[] = [];
  isAnswering = true;
  voices: ReadonlyArray<object> = deviceVoices;
  readonly #listeners = new Map<string, FakeListener>();

  constructor() {
    vi.stubGlobal('speechSynthesis', this);
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  }

  get texts(): ReadonlyArray<string> {
    return this.spoken.map(({ text }) => text);
  }

  addEventListener(type: string, listener: FakeListener): void {
    this.#listeners.set(type, listener);
  }

  fireLast(type: string, details: object = {}): void {
    this.spoken.at(-1)?.fire(type, details);
  }

  getVoices(): ReadonlyArray<object> {
    return this.voices;
  }

  speak(utterance: FakeUtterance): void {
    this.spoken.push(utterance);
    if (this.isAnswering) {
      utterance.fire('start', {});
    }
  }

  updateVoices(voices: ReadonlyArray<object>): void {
    this.voices = voices;
    this.#listeners.get('voiceschanged')?.({});
  }
}
