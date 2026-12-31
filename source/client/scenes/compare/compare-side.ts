import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { Reading } from '#source/client/family/disagreements';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { MarkedLine } from '#source/client/scenes/compare/compare-lines';
import { closestElement, ignoreFailure } from '#source/client/controls/elements';
import { elementOf } from '#source/client/page/dom';
import { linesOf, markedLines } from '#source/client/scenes/compare/compare-lines';
import { choiceHtml, choiceName, linesHtml } from '#source/client/scenes/compare/compare-markup';
import { CompareSheet } from '#source/client/scenes/compare/compare-sheet';
import { PictureState, setPictureState } from '#source/client/scenes/documents/picture-state';
import { compareTexts, pictureOfText } from '#source/client/texts/compare-texts';
import { sheetPlaceText } from '#source/client/texts/documents-texts';

const MARKED_CLASS = 'marked';
const ZOOM_STEP = 1.6;

export class CompareSide {
  #familyDocument: FamilyDocument | null = null;
  #marked: ReadonlyArray<MarkedLine> = [];
  readonly #number: number;
  readonly #sheet: CompareSheet;

  constructor(number: number, onChoose: () => void) {
    this.#number = number;
    this.#sheet = new CompareSheet(this.#part('canvas', HTMLCanvasElement), (line) => {
      this.#mark([line]);
    });
    this.#part('choice').addEventListener('click', onChoose);
    this.#part('wait').addEventListener('click', () => {
      if (this.#familyDocument == null) {
        onChoose();
      } else {
        this.#open(this.#sheet.sheetIndex);
      }
    });
    this.#part('side').addEventListener('click', (event) => {
      this.#answer(event);
    });
  }

  close(): void {
    this.#sheet.close();
  }

  focus(): void {
    this.#part('choice').focus({ preventScroll: true });
  }

  show(familyDocument: FamilyDocument | null, reading: Reading | null): void {
    const isSame = this.#familyDocument === familyDocument;
    this.#familyDocument = familyDocument;
    this.#part('choice').innerHTML = choiceHtml(familyDocument);
    this.#part('choice').setAttribute('aria-label', choiceName(familyDocument));
    this.#part('says').hidden = reading == null;
    this.#part('reading').textContent = reading?.text ?? '';
    if (familyDocument == null) {
      this.#part('text').innerHTML = '';
      this.#part('sheets').hidden = true;
      this.#showState(PictureState.WAITING, compareTexts.chooseHint);
      return;
    }
    if (!isSame) {
      this.#part('canvas').setAttribute('aria-label', pictureOfText(familyDocument.title));
      this.#part('text').innerHTML = linesHtml(familyDocument);
    }
    this.#showReading(familyDocument, reading, isSame);
  }

  #answer(event: Event): void {
    const lineNumber = closestElement(event, '[data-line-number]')?.dataset.lineNumber;
    const { turn, zoom } = closestElement(event, 'button')?.dataset ?? {};
    if (lineNumber != null && this.#familyDocument != null) {
      const line = linesOf(this.#familyDocument)[numberFrom(lineNumber)];
      this.#mark(line == null ? [] : [line]);
    } else if (turn != null) {
      this.#open(this.#sheet.sheetIndex + numberFrom(turn));
    } else if (zoom != null) {
      this.#sheet.zoom(zoom === 'in' ? 1 / ZOOM_STEP : ZOOM_STEP);
    }
  }

  #mark(marked: ReadonlyArray<MarkedLine>): void {
    const [first] = marked;
    this.#showMarks(marked);
    if (first != null && first.sheet !== this.#sheet.sheetIndex) {
      this.#open(first.sheet);
    } else {
      this.#sheet.mark(marked);
    }
  }

  #open(sheetIndex: number): void {
    this.#load(sheetIndex).catch(ignoreFailure);
  }

  async #load(sheetIndex: number): Promise<void> {
    const familyDocument = this.#familyDocument;
    if (familyDocument == null) {
      return;
    }
    this.#showState(PictureState.LOADING, compareTexts.opening);
    this.#showSheetPlace(sheetIndex, familyDocument.sheets.length);
    try {
      if (await this.#sheet.show(familyDocument, sheetIndex, this.#marked)) {
        this.#showState(PictureState.READY, '');
      }
    } catch {
      if (this.#familyDocument === familyDocument) {
        this.#showState(PictureState.BROKEN, compareTexts.failure);
      }
    }
  }

  #part(name: string): HTMLElement;
  #part<T extends HTMLElement>(name: string, kind: new () => T): T;
  #part(name: string, kind = HTMLElement): HTMLElement {
    return elementOf(`compare-${name}-${String(this.#number)}`, kind);
  }

  #showMarks(marked: ReadonlyArray<MarkedLine>): void {
    this.#marked = marked;
    const places = new Set(marked.map(({ line }) => line));
    const lines = this.#familyDocument == null ? [] : linesOf(this.#familyDocument);
    const text = this.#part('text');
    let first: HTMLElement | null = null;
    for (const element of text.querySelectorAll<HTMLElement>('[data-line-number]')) {
      const line = lines[numberFrom(element.dataset.lineNumber)]?.line;
      const isMarked = line != null && places.has(line);
      element.classList.toggle(MARKED_CLASS, isMarked);
      first ??= isMarked ? element : null;
    }
    text.dataset.marked = String(first != null);
    text.scrollTop = first == null ? 0 : first.offsetTop - text.clientHeight * 0.3;
  }

  #showReading(familyDocument: FamilyDocument, reading: Reading | null, isOpen: boolean): void {
    const marked = markedLines(familyDocument, reading);
    const [first] = marked.length === 0 ? linesOf(familyDocument) : marked;
    const sheetIndex = first?.sheet ?? 0;
    this.#showMarks(marked);
    if (isOpen && sheetIndex === this.#sheet.sheetIndex) {
      this.#sheet.mark(marked);
    } else {
      this.#open(sheetIndex);
    }
  }

  #showSheetPlace(sheetIndex: number, sheetCount: number): void {
    this.#part('sheets').hidden = sheetCount < 2;
    this.#part('place').textContent = sheetPlaceText(sheetIndex + 1, sheetCount);
    for (const button of this.#part('sheets').querySelectorAll('button')) {
      const next = sheetIndex + numberFrom(button.dataset.turn);
      button.disabled = next < 0 || next >= sheetCount;
    }
  }

  #showState(state: PictureState, text: string): void {
    setPictureState(this.#part('side'), state);
    this.#part('status').textContent = text;
  }
}
