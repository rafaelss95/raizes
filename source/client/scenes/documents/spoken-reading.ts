import type { FamilyDocument } from '#source/client/family/family-types';
import type { DocumentReader } from '#source/client/scenes/documents/document-reader';
import type { SpokenPhrase } from '#source/client/scenes/documents/reading-voice';
import { TextPart } from '#source/client/family/document-text';
import { isMotionReduced } from '#source/client/page/dom';
import { ReadingStage } from '#source/client/scenes/documents/reading-stage';
import {
  canSpeak,
  ReadingVoice,
  VoiceState,
  watchVoices,
} from '#source/client/scenes/documents/reading-voice';
import { spokenPhrases } from '#source/client/scenes/documents/spoken-parts';

export const silentReading: SpokenView = {
  isGuiding: false,
  part: null,
  phrase: null,
  state: VoiceState.SILENT,
};

export class SpokenReading {
  readonly #familyDocument: FamilyDocument;
  readonly #lineCount: number;
  readonly #listeners: SpokenListeners;
  #part: TextPart | null = null;
  readonly #reader: DocumentReader;
  readonly #voice = new ReadingVoice({
    onChange: (): void => this.#follow(),
    onWord: (): void => this.#guideReader(),
  });

  constructor(familyDocument: FamilyDocument, reader: DocumentReader, listeners: SpokenListeners) {
    this.#familyDocument = familyDocument;
    this.#lineCount = familyDocument.passages.flatMap(({ lines }) => lines).length;
    this.#listeners = listeners;
    this.#reader = reader;
  }

  changeRate(rate: number): void {
    this.#voice.changeRate(rate);
  }

  listen(wanted: TextPart): void {
    if (wanted !== this.#part) {
      this.#start(wanted);
    } else if (this.#voice.state === VoiceState.SPEAKING) {
      this.#voice.pause();
    } else {
      this.#voice.resume();
    }
  }

  get part(): TextPart | null {
    return this.#part;
  }

  silence(): void {
    this.#voice.stop();
  }

  watch(): () => void {
    return watchVoices(() => {
      if (this.#voice.state === VoiceState.MISSING && canSpeak()) {
        this.silence();
      }
    });
  }

  #follow(): void {
    const { phrase, state } = this.#voice;
    if (phrase == null) {
      this.#part = null;
    }
    this.#guideReader();
    const isGuiding =
      this.#part === TextPart.TRANSCRIPTION && this.#reader.stage === ReadingStage.READING;
    this.#listeners.onChange({ isGuiding, part: this.#part, phrase, state });
  }

  #guideReader(): void {
    const { phrase, spokenShare, state } = this.#voice;
    this.#reader.followVoice(
      phrase == null || this.#part !== TextPart.TRANSCRIPTION
        ? null
        : { isPaused: state === VoiceState.PAUSED, places: phrase.places, spokenShare },
    );
  }

  #makeRoom(part: TextPart): void {
    const { readLineCount, stage } = this.#reader;
    if (part !== TextPart.TRANSCRIPTION || isMotionReduced()) {
      this.#reader.skip();
    } else if (stage !== ReadingStage.READING || readLineCount === this.#lineCount) {
      this.#listeners.onRestart();
    }
  }

  #start(part: TextPart): void {
    const phrases = spokenPhrases(this.#familyDocument, part, this.#startLine());
    if (canSpeak()) {
      this.#makeRoom(part);
      this.#part = part;
    }
    this.#voice.start(phrases);
  }

  #startLine(): number {
    const { readLineCount, stage } = this.#reader;
    return stage === ReadingStage.READING && readLineCount < this.#lineCount ? readLineCount : 0;
  }
}

type SpokenListeners = { onChange: (spoken: SpokenView) => void; onRestart: () => void };

export type SpokenView = {
  isGuiding: boolean;
  part: TextPart | null;
  phrase: SpokenPhrase | null;
  state: VoiceState;
};
