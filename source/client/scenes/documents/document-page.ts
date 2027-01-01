import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { DocumentLine, FamilyDocument } from '#source/client/family/family-types';
import type { LinePlace, ReadingScript } from '#source/client/scenes/documents/reading-script';
import { personAddress } from '#source/client/app/page-address';
import { elementOf, escapedHtml, isMotionReduced } from '#source/client/page/dom';
import { canvasOf } from '#source/client/scenes/camera/canvas-frame';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { setPlaceOf } from '#source/client/scenes/documents/document-sets';
import { isJoinedToNext, joinedText } from '#source/client/scenes/documents/line-joins';
import { lineProgress } from '#source/client/scenes/documents/reading-script';
import { placesAttribute } from '#source/client/scenes/documents/text-places';
import {
  documentTexts,
  isSignature,
  sheetPlaceText,
  sourceLinkText,
} from '#source/client/texts/documents-texts';

const PERSON_PATTERN = /\[([^|\]]+)\|(\w+)\]/gu;

export function documentElements(): DocumentElements {
  const viewer = elementOf('document', HTMLElement);
  return {
    canvas: canvasOf(viewer),
    end: elementOf('document-end', HTMLElement),
    nextSheet: elementOf('document-next-sheet', HTMLElement),
    previousSheet: elementOf('document-previous-sheet', HTMLElement),
    sheetPlace: elementOf('document-sheet-place', HTMLElement),
    sheets: elementOf('document-sheets', HTMLElement),
    skip: elementOf('document-skip', HTMLElement),
    status: elementOf('document-status', HTMLElement),
    text: elementOf('document-text', HTMLElement),
    viewer,
  };
}

export function followText(
  { end, skip, text, viewer }: DocumentElements,
  script: ReadingScript,
  time: number,
): void {
  const behavior = isMotionReduced() ? 'auto' : 'smooth';
  for (const element of text.querySelectorAll<HTMLElement>('.old-line')) {
    const progress = lineProgress(script, linePlaceOf(element), time);
    const isReading = progress > 0 && progress < 1;
    if (isReading && !element.classList.contains('reading')) {
      text.scrollTo({ behavior, top: element.offsetTop - text.clientHeight * 0.4 });
    }
    element.classList.toggle('line-read', progress > 0);
    element.classList.toggle('reading', isReading);
  }
  const isFinished = time >= script.total;
  if (isFinished === viewer.classList.contains('finished')) {
    return;
  }
  viewer.classList.toggle('finished', isFinished);
  Object.assign(skip, { textContent: isFinished ? documentTexts.readAgain : documentTexts.skip });
  if (isFinished && !isBeingUsed(text)) {
    text.scrollTo({ behavior, top: end.offsetTop - 12 });
  }
}

export function oldTextHtml({ passages }: FamilyDocument): string {
  const lines = passages.flatMap((passage, passageIndex) =>
    passage.lines.map((line, lineIndex) =>
      lineHtml(line, passage.lines[lineIndex + 1], { lineIndex, passageIndex }),
    ),
  );
  return lines.join('');
}

export function showSheetPlace(
  { nextSheet, previousSheet, sheetPlace, sheets }: DocumentElements,
  familyDocument: FamilyDocument,
  sheetIndex: number,
): void {
  const { countAfter, countBefore, nextId, previousId } = setPlaceOf(familyDocument);
  const ownCount = familyDocument.sheets.length;
  const total = countBefore + ownCount + countAfter;
  const place = sheetPlaceText(countBefore + sheetIndex + 1, total);
  Object.assign(sheets, { hidden: total < 2 });
  if (sheetPlace.textContent === place) {
    return;
  }
  Object.assign(sheetPlace, { textContent: place });
  Object.assign(nextSheet, { disabled: nextId == null && sheetIndex === ownCount - 1 });
  Object.assign(previousSheet, { disabled: previousId == null && sheetIndex === 0 });
  showLink(familyDocument, sheetIndex);
}

export function writeDocument(familyDocument: FamilyDocument): void {
  elementOf('document-sheet-place', HTMLElement).textContent = '';
  elementOf('document-title', HTMLElement).textContent = familyDocument.title;
  elementOf('document-clue', HTMLElement).hidden = familyDocument.isClue !== true;
  elementOf('document-people', HTMLElement).textContent = ownerAndYear(familyDocument);
  elementOf('document-original', HTMLElement).innerHTML = oldTextHtml(familyDocument);
  elementOf('document-location', HTMLElement).textContent = `${familyDocument.location}.`;
  showLink(familyDocument, 0);
}

function isBeingUsed(text: HTMLElement): boolean {
  return ['.marked', '.read-aloud', '.showing-today'].some(
    (selector) => text.querySelector(selector) != null,
  );
}

function lineHtml(
  line: DocumentLine,
  next: DocumentLine | undefined,
  { lineIndex, passageIndex }: LinePlace,
): string {
  const { text } = line;
  const lineBreak = isSignature(text) ? '<br>' : '';
  const gap = isJoinedToNext(line) ? '' : ' ';
  const content = escapedHtml(joinedText(text, next)).replaceAll(
    PERSON_PATTERN,
    (_match, name: string, id: string) =>
      `<a class="name-link" href="${escapedHtml(personAddress(id))}" data-person="${id}">${name}</a>`,
  );
  const place = `data-line="${String(lineIndex)}" data-passage="${String(passageIndex)}" ${placesAttribute([{ firstLine: lineIndex, lastLine: lineIndex, passage: passageIndex }])}`;
  return `${lineBreak}<span class="old-line" ${place}>${content}</span>${gap}`;
}

function linePlaceOf({ dataset }: HTMLElement): LinePlace {
  return { lineIndex: numberFrom(dataset.line), passageIndex: numberFrom(dataset.passage) };
}

function showLink({ address, sheetAddresses = [] }: FamilyDocument, sheetIndex: number): void {
  const shownAddress = sheetAddresses[sheetIndex] ?? address;
  const link = elementOf('document-link', HTMLAnchorElement);
  link.href = shownAddress;
  link.textContent = sourceLinkText(shownAddress);
}

export type DocumentElements = {
  canvas: HTMLCanvasElement;
  end: HTMLElement;
  nextSheet: HTMLElement;
  previousSheet: HTMLElement;
  sheetPlace: HTMLElement;
  sheets: HTMLElement;
  skip: HTMLElement;
  status: HTMLElement;
  text: HTMLElement;
  viewer: HTMLElement;
};
