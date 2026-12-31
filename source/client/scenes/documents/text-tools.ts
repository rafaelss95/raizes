import type { FamilyDocument } from '#source/client/family/family-types';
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
import { closestElement } from '#source/client/scenes/camera/dialog-motion';
import {
  deviceVoice,
  ReadingVoice,
  watchVoices,
} from '#source/client/scenes/documents/reading-voice';
import { sentencesOf, transcribedPhrases } from '#source/client/scenes/documents/spoken-phrases';
import { sentenceHtml, summaryPlaces } from '#source/client/scenes/documents/text-places';
import { chooseTextTab, showTextTabs } from '#source/client/scenes/documents/text-tabs';
import {
  correctText,
  documentTexts,
  listenText,
  pauseText,
  resumeText,
} from '#source/client/texts/documents-texts';
import { hasManagement } from '#source/infrastructure/profile-permissions';

const HIGHEST_SHARE = 0.12;
const LOWEST_SHARE = 0.72;
const PAUSE_SHAPE = '<path d="M9 6v12M15 6v12"/>';
const PENCIL_SHAPE =
  '<path d="M4 20l1.100-4.300L16.300 4.500a2.200 2.200 0 0 1 3.200 3.200L8.300 18.900z"/>';
const PLAY_SHAPE = '<path d="M8 5.500l10.500 6.500L8 18.500z"/>';
const SPEAKER_SHAPE =
  '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>';
const SPOKEN_CLASS = 'read-aloud';
const parts = Object.values(TextPart);

export class TextTools {
  #familyDocument: FamilyDocument | null = null;
  readonly #onUse: () => void;
  #part: TextPart | null = null;
  readonly #text: HTMLElement;
  readonly #voice = new ReadingVoice(() => {
    this.#follow();
  });

  constructor(text: HTMLElement, onUse: () => void) {
    this.#onUse = onUse;
    this.#text = text;
    text.addEventListener('click', (event) => {
      const { correct, listen, textTab } = closestElement(event, 'button')?.dataset ?? {};
      this.#correct(textPartOrNull(correct));
      this.#listen(textPartOrNull(listen));
      this.#choose(textPartOrNull(textTab));
    });
    watchVoices(() => {
      this.#drawTools();
    });
  }

  show(familyDocument: FamilyDocument): void {
    this.silence();
    this.#familyDocument = familyDocument;
    elementOf('document-modern', HTMLElement).innerHTML = summaryHtml(familyDocument);
    showTextTabs(familyDocument);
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
      this.#onUse();
      const { offsetTop } = elementOf('text-tabs', HTMLElement);
      this.#text.scrollTo({ behavior: isMotionReduced() ? 'auto' : 'smooth', top: offsetTop - 12 });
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
    const hasVoice = deviceVoice() != null;
    const isDirect = familyDocument != null && canCorrectDocument(familyDocument);
    for (const part of parts) {
      elementOf(`${part}-tools`, HTMLElement).innerHTML = [
        hasVoice ? this.#listenHtml(part) : '',
        isGuest() || !(isDirect || currentPermissions().canSend)
          ? ''
          : toolHtml('correct', part, correctText(part, isDirect), PENCIL_SHAPE),
      ].join('');
    }
  }

  #follow(): void {
    const { phrase } = this.#voice;
    if (phrase == null) {
      this.#part = null;
    }
    const isLiteral = this.#part === TextPart.TRANSCRIPTION;
    const hint = elementOf('voice-hint', HTMLElement);
    hint.hidden = !isLiteral;
    hint.textContent = isLiteral ? documentTexts.literalVoice : '';
    for (const element of this.#text.querySelectorAll(`.${SPOKEN_CLASS}`)) {
      element.classList.remove(SPOKEN_CLASS);
    }
    for (const element of phrase?.elements ?? []) {
      element.classList.add(SPOKEN_CLASS);
    }
    this.#scrollTo(phrase);
    this.#showListenState();
  }

  #listen(part: TextPart | null): void {
    if (part == null || this.#familyDocument == null) {
      return;
    }
    if (part !== this.#part) {
      this.#part = part;
      this.#onUse();
      this.#voice.start(this.#phrasesOf(this.#familyDocument, part));
    } else if (this.#voice.isSpeaking) {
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
    if (part !== this.#part) {
      return { shape: SPEAKER_SHAPE, text: listenText(part) };
    }
    return this.#voice.isSpeaking
      ? { shape: PAUSE_SHAPE, text: pauseText(part) }
      : { shape: PLAY_SHAPE, text: resumeText(part) };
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

  #phrasesOf(familyDocument: FamilyDocument, part: TextPart): ReadonlyArray<SpokenPhrase> {
    switch (part) {
      case TextPart.SUMMARY:
        return sentencePhrases('document-modern');
      case TextPart.TODAY:
        return sentencePhrases('document-today');
      case TextPart.TRANSCRIPTION: {
        const lines = [...this.#text.querySelectorAll('.old-line')];
        return transcribedPhrases(familyDocument).map(({ firstLine, lineCount, text }) => ({
          elements: lines.slice(firstLine, firstLine + lineCount),
          text,
        }));
      }
    }
  }

  #scrollTo(phrase: SpokenPhrase | null): void {
    const [element] = phrase?.elements ?? [];
    if (!(element instanceof HTMLElement)) {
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
}

function iconHtml(shape: string): string {
  return `<svg aria-hidden="true" class="scene-icon" viewBox="0 0 24 24">${shape}</svg>`;
}

function sentencePhrases(name: string): ReadonlyArray<SpokenPhrase> {
  const sentences = elementOf(name, HTMLElement).querySelectorAll('.text-sentence');
  return [...sentences].map((element) => ({ elements: [element], text: element.textContent }));
}

function summaryHtml({ modernText, summaryLinks = [] }: FamilyDocument): string {
  return sentencesOf(modernText)
    .map((sentence) => sentenceHtml(sentence, summaryPlaces(sentence, summaryLinks)))
    .join('');
}

function toolHtml(action: string, part: TextPart, text: string, shape: string): string {
  return `<button aria-label="${text}" class="scene-button text-tool" data-${action}="${part}" data-label="${text}" type="button">${iconHtml(shape)}</button>`;
}

type ToolLook = { shape: string; text: string };
