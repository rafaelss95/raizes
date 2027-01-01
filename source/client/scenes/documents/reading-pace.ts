import type { ReadingScript } from '#source/client/scenes/documents/reading-script';
import type { VoicePlace } from '#source/client/scenes/documents/voice-pace';
import { rateToVoice, voiceSpan } from '#source/client/scenes/documents/voice-pace';

export class ReadingPace {
  #place: HeardPlace | null = null;
  #rate = 1;

  get isPaused(): boolean {
    return this.#place?.isPaused === true;
  }

  changeRate(rate: number): void {
    this.#rate = rate;
  }

  followVoice(place: HeardPlace | null): void {
    this.#place = place;
  }

  rateAt(script: ReadingScript, time: number): number {
    if (this.isPaused) {
      return 0;
    }
    const span = this.#place == null ? null : voiceSpan(script, this.#place);
    return this.#rate * (span == null ? 1 : rateToVoice(time, span));
  }
}

export type HeardPlace = Hearing & VoicePlace;

type Hearing = { isPaused: boolean };
