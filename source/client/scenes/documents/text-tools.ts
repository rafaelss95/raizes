import type { FamilyDocument } from '#source/client/family/family-types';
import type { DocumentReader } from '#source/client/scenes/documents/document-reader';
import type { ReadingSpeed } from '#source/client/scenes/documents/reading-speed';
import type { SpokenPhrase } from '#source/client/scenes/documents/reading-voice';
import { loadRole } from '#source/client/access/access-client';
import { currentPermissions } from '#source/client/access/access-role';
import { canCorrectDocument } from '#source/client/access/edit-right';
import { pageAction } from '#source/client/app/page-actions';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { ignoreFailure } from '#source/client/controls/elements';
import { TextPart, textPartOrNull } from '#source/client/family/document-text';
import { isGuest } from '#source/client/family/family-store';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { closestElement } from '#source/client/scenes/camera/window-motion';
import {
  showChosenSpeed,
  showVoiceState,
  startReadingBar,
} from '#source/client/scenes/documents/reading-bar';
import { chooseSpeed, chosenSpeed, speedRate } from '#source/client/scenes/documents/reading-speed';
import { ReadingStage } from '#source/client/scenes/documents/reading-stage';
import {
  canSpeak,
  ReadingVoice,
  VoiceState,
  watchVoices,
} from '#source/client/scenes/documents/reading-voice';
import { spokenPhrases } from '#source/client/scenes/documents/spoken-parts';
import { sentencesOf } from '#source/client/scenes/documents/spoken-phrases';
import {
  clearMarkedTexts,
  sentenceHtml,
  summaryPlaces,
} from '#source/client/scenes/documents/text-places';
import {
  chooseTextTab,
  showTextTabs,
  shownTextPart,
} from '#source/client/scenes/documents/text-tabs';
import { iconHtml, voiceShape } from '#source/client/scenes/documents/voice-look';
import { correctText, documentTexts } from '#source/client/texts/documents-texts';
import { voiceToolText } from '#source/client/texts/voice-texts';
import { hasManagement } from '#source/infrastructure/profile-permissions';

const HIGHEST_SHARE = 0.12;
const LOWEST_SHARE = 0.72;
const PENCIL_SHAPE =
  '<path d="M4 20l1.100-4.300L16.300 4.500a2.200 2.200 0 0 1 3.200 3.200L8.300 18.900z"/>';
const SPOKEN_CLASS = 'read-aloud';
const readingElements = ['document-modern', 'document-original', 'document-today'] as const;
const parts = Object.values(TextPart);
const spokenItems = {
  [TextPart.SUMMARY]: {
    element: 'document-modern',
    selector: '.text-sentence',
  },
  [TextPart.TODAY]: { element: 'document-today', selector: '.text-sentence' },
  [TextPart.TRANSCRIPTION]: {
    element: 'document-original',
    selector: '.old-line',
  },
} satisfies Record<TextPart, SpokenItems>;

export class TextTools {
  #familyDocument: FamilyDocument | null = null;
  #part: TextPart | null = null;
  readonly #reader: DocumentReader;
  readonly #text: HTMLElement;
  readonly #voice = new ReadingVoice({
    onChange: (): void => this.#follow(),
    onWord: (): void => this.#guideReader(),
  });

  constructor(text: HTMLElement, reader: DocumentReader) {
    this.#reader = reader;
    this.#text = text;
    text.addEventListener('click', (event) => {
      const { correct, listen, textTab } = closestElement(event, 'button')?.dataset ?? {};
      this.#correct(textPartOrNull(correct));
      this.#listen(textPartOrNull(listen));
      this.#choose(textPartOrNull(textTab));
    });
    startReadingBar({
      changeSpeed: (speed): void => {
        chooseSpeed(speed);
        this.#useSpeed(speed);
      },
      listen: (): void => {
        if (this.#familyDocument != null) {
          this.#listen(this.#part ?? shownTextPart(this.#familyDocument));
        }
      },
    });
    this.#useSpeed(chosenSpeed());
    showVoiceState(this.#voice.state);
    watchVoices(() => {
      if (this.#voice.state === VoiceState.MISSING && canSpeak()) {
        this.silence();
      }
    });
  }

  show(familyDocument: FamilyDocument): void {
    this.silence();
    this.#familyDocument = familyDocument;
    elementOf('document-modern', HTMLElement).innerHTML = summaryHtml(familyDocument);
    showTextTabs(familyDocument);
    for (const name of readingElements) {
      pageAction('markGlossary')([elementOf(name, HTMLElement)]);
    }
    this.#drawTools();
    this.#nameForRole().catch(ignoreFailure);
  }

  silence(): void {
    this.#voice.stop();
  }

  #choose(part: TextPart | null): void {
    if (part != null) {
      this.silence();
      chooseTextTab(part);
      this.#reader.skip();
      const { offsetTop } = elementOf('text-tabs', HTMLElement);
      this.#text.scrollTo({
        behavior: isMotionReduced() ? 'auto' : 'smooth',
        top: offsetTop - 12,
      });
    }
  }

  #correct(part: TextPart | null): void {
    if (part != null && this.#familyDocument != null) {
      this.silence();
      pageAction('openCorrection')([this.#familyDocument.id, part].join(VALUE_SEPARATOR));
    }
  }

  #drawTools(): void {
    const familyDocument = this.#familyDocument;
    const isDirect = familyDocument != null && canCorrectDocument(familyDocument);
    for (const part of parts) {
      elementOf(`${part}-tools`, HTMLElement).innerHTML = [
        this.#listenHtml(part),
        isGuest() || !(isDirect || currentPermissions().canSend)
          ? ''
          : toolHtml('correct', part, correctText(part, isDirect), PENCIL_SHAPE),
      ].join('');
    }
  }

  #follow(): void {
    const { phrase, state } = this.#voice;
    if (phrase == null) {
      this.#part = null;
    }
    this.#guideReader();
    const isLiteral = this.#part === TextPart.TRANSCRIPTION;
    const isGuiding = isLiteral && this.#reader.stage === ReadingStage.READING;
    const hint = elementOf('voice-hint', HTMLElement);
    hint.hidden = !isLiteral || isGuiding;
    hint.textContent = isLiteral ? documentTexts.literalVoice : '';
    for (const element of this.#text.querySelectorAll(`.${SPOKEN_CLASS}`)) {
      element.classList.remove(SPOKEN_CLASS);
    }
    if (!isGuiding) {
      const spoken = this.#spokenItems(phrase);
      for (const element of spoken) {
        element.classList.add(SPOKEN_CLASS);
      }
      this.#scrollTo(spoken.at(0));
    }
    showVoiceState(state);
    this.#showListenState();
  }

  #guideReader(): void {
    const { phrase, spokenShare, state } = this.#voice;
    this.#reader.followVoice(
      phrase == null || this.#part !== TextPart.TRANSCRIPTION
        ? null
        : {
            isPaused: state === VoiceState.PAUSED,
            places: phrase.places,
            spokenShare,
          },
    );
  }

  #listen(part: TextPart | null): void {
    if (part == null || this.#familyDocument == null) {
      return;
    }
    if (part !== this.#part) {
      this.#start(this.#familyDocument, part);
    } else if (this.#voice.state === VoiceState.SPEAKING) {
      this.#voice.pause();
    } else {
      this.#voice.resume();
    }
  }

  #listenHtml(part: TextPart): string {
    const { shape, text } = this.#listenLook(part);
    return toolHtml('listen', part, text, shape);
  }

  #listenLook(part: TextPart): ToolLook {
    const state = part === this.#part ? this.#voice.state : VoiceState.SILENT;
    return { shape: voiceShape(state), text: voiceToolText(state, part) };
  }

  async #nameForRole(): Promise<void> {
    if (isGuest()) {
      return;
    }
    const { permissions } = await loadRole();
    if (hasManagement(permissions) || !permissions.canSend) {
      this.#drawTools();
    }
  }

  #spokenItems(phrase: SpokenPhrase | null): ReadonlyArray<HTMLElement> {
    if (phrase == null || this.#part == null) {
      return [];
    }
    const { element, selector } = spokenItems[this.#part];
    const items = [...elementOf(element, HTMLElement).querySelectorAll<HTMLElement>(selector)];
    return items.slice(phrase.firstItem, phrase.firstItem + phrase.itemCount);
  }

  #scrollTo(element: HTMLElement | undefined): void {
    if (element == null) {
      return;
    }
    const { clientHeight, scrollTop } = this.#text;
    const place = (element.offsetTop - scrollTop) / clientHeight;
    if (place < HIGHEST_SHARE || place > LOWEST_SHARE) {
      this.#text.scrollTo({
        behavior: isMotionReduced() ? 'auto' : 'smooth',
        top: element.offsetTop - clientHeight * HIGHEST_SHARE * 2,
      });
    }
  }

  #showListenState(): void {
    for (const button of this.#text.querySelectorAll<HTMLElement>('[data-listen]')) {
      const part = textPartOrNull(button.dataset.listen);
      if (part != null) {
        const { shape, text } = this.#listenLook(part);
        button.innerHTML = iconHtml(shape);
        button.dataset.label = text;
        button.setAttribute('aria-label', text);
      }
    }
  }

  #start(familyDocument: FamilyDocument, part: TextPart): void {
    const phrases = spokenPhrases(familyDocument, part, this.#startLine());
    if (canSpeak()) {
      this.#makeRoom(part);
      this.#part = part;
    }
    this.#voice.start(phrases);
  }

  #startLine(): number {
    const { readLineCount, stage } = this.#reader;
    const lineCount = this.#text.querySelectorAll('.old-line').length;
    return stage === ReadingStage.READING && readLineCount < lineCount ? readLineCount : 0;
  }

  #makeRoom(part: TextPart): void {
    const { readLineCount, stage } = this.#reader;
    if (part !== TextPart.TRANSCRIPTION || isMotionReduced()) {
      this.#reader.skip();
    } else if (
      stage !== ReadingStage.READING ||
      readLineCount === this.#text.querySelectorAll('.old-line').length
    ) {
      clearMarkedTexts(this.#text);
      this.#reader.readAgain();
      this.#text.scrollTo({ top: 0 });
    }
  }

  #useSpeed(speed: ReadingSpeed): void {
    const rate = speedRate(speed);
    showChosenSpeed(speed);
    this.#reader.pace.changeRate(rate);
    this.#voice.changeRate(rate);
  }
}

function summaryHtml({ modernText, summaryLinks = [] }: FamilyDocument): string {
  return sentencesOf(modernText)
    .map((sentence) => sentenceHtml(sentence, summaryPlaces(sentence, summaryLinks)))
    .join('');
}

function toolHtml(action: string, part: TextPart, text: string, shape: string): string {
  return `<button aria-label="${text}" class="scene-button text-tool" data-${action}="${part}" data-label="${text}" type="button">${iconHtml(shape)}</button>`;
}

type SpokenItems = { element: string; selector: string };

type ToolLook = { shape: string; text: string };
