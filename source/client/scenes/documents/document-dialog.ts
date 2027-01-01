import type { DocumentOpening } from '#source/client/app/page-actions';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import type { SheetImage } from '#source/client/scenes/documents/sheet-pictures';
import type { DocumentHit } from '#source/client/search/document-hit';
import type { SearchedWords } from '#source/client/search/found-words';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  openWindows,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { isLockedDocument } from '#source/client/family/document-access';
import { TextPart } from '#source/client/family/document-text';
import { family, personOf } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { addCameraGestures } from '#source/client/scenes/camera/camera-gestures';
import {
  fadeIn,
  fadeOut,
  closestElement,
  focusedElement,
  isShown,
  returnFocus,
} from '#source/client/scenes/camera/dialog-motion';
import {
  showDocumentLevel,
  startDocumentLevel,
} from '#source/client/scenes/documents/document-level';
import { documentElements, writeDocument } from '#source/client/scenes/documents/document-page';
import { DocumentReader } from '#source/client/scenes/documents/document-reader';
import { showFoundText } from '#source/client/scenes/documents/found-text';
import { goOnReading } from '#source/client/scenes/documents/go-on-reading';
import {
  PictureState,
  setPictureState,
  waitForPicture,
} from '#source/client/scenes/documents/picture-state';
import {
  listenToPointer,
  listenToSelection,
  showPlacedTexts,
} from '#source/client/scenes/documents/place-choice';
import { ReadingStage } from '#source/client/scenes/documents/reading-stage';
import {
  loadedPicture,
  releasePicture,
  startPictureDecoder,
} from '#source/client/scenes/documents/sheet-pictures';
import {
  isLockedOnlyForOther,
  shownDocument,
} from '#source/client/scenes/documents/shown-documents';
import { personPassage, selectedElements } from '#source/client/scenes/documents/text-places';
import { chooseTextTab } from '#source/client/scenes/documents/text-tabs';
import { TextTools } from '#source/client/scenes/documents/text-tools';
import { documentHit, FoundPart } from '#source/client/search/document-hit';
import { searchedWords } from '#source/client/search/found-words';
import { documentTexts, lockedAsText, lockedTexts } from '#source/client/texts/documents-texts';

const tabOfPart = {
  [FoundPart.SUMMARY]: TextPart.TRANSCRIPTION,
  [FoundPart.TITLE]: TextPart.TRANSCRIPTION,
  [FoundPart.TODAY]: TextPart.TODAY,
  [FoundPart.TRANSCRIPTION]: TextPart.TRANSCRIPTION,
} satisfies Record<FoundPart, TextPart>;

export function startDocuments(): void {
  startPictureDecoder();
  const elements = documentElements();
  const reader = new DocumentReader(elements);
  const tools = new TextTools(elements.text, reader);
  const dialog: DocumentDialog = {
    elements,
    focusBefore: null,
    images: [],
    openingNumber: 0,
    reader,
    searchText: '',
    tools,
  };
  const open = (id: string, opening: DocumentOpening = {}): void => {
    openDocument(dialog, id, opening).catch(() => {
      showFailure(elements);
    });
  };
  registerPageActions({ openDocument: open });
  registerWindow(WindowName.DOCUMENT, {
    close: () => {
      closeDocument(dialog);
    },
    open: (id) => {
      open(id);
    },
  });
  listenToViewer(dialog, open);
  startDocumentLevel();
}

function closeDocument(dialog: DocumentDialog): void {
  const { elements, focusBefore, reader, tools } = dialog;
  const { viewer } = elements;
  if (!isShown(viewer) || reader.familyDocument == null) {
    return;
  }
  reader.close();
  tools.silence();
  releasePictures(dialog);
  closedWindow(WindowName.DOCUMENT);
  fadeOut(viewer, 240, () => {
    if (reader.familyDocument == null) {
      viewer.hidden = true;
    }
  });
  returnFocus(focusBefore);
}

function isCovered(): boolean {
  return openWindows().has(WindowName.CORRECTION) || openWindows().has(WindowName.COMPARE);
}

function listenToSheet(dialog: DocumentDialog): void {
  const { elements, reader, tools } = dialog;
  const { canvas, nextSheet, previousSheet } = elements;
  nextSheet.addEventListener('click', () => {
    tools.silence();
    reader.goToSheet(reader.shownSheetIndex + 1);
  });
  previousSheet.addEventListener('click', () => {
    tools.silence();
    reader.goToSheet(reader.shownSheetIndex - 1);
  });
  addCameraGestures(canvas, {
    camera: () => reader.camera,
    change: (camera) => {
      reader.moveTo(camera);
    },
    limits: () => reader.limits(),
    tap: (point) => {
      tapPicture(dialog, point);
    },
  });
  new ResizeObserver(() => {
    reader.measure();
  }).observe(canvas);
}

function listenToCompare({ reader, tools }: DocumentDialog): void {
  elementOf('document-compare', HTMLElement).addEventListener('click', () => {
    tools.silence();
    reader.skip();
    pageAction('openCompare')(reader.familyDocument?.id);
  });
}

function listenToViewer(
  dialog: DocumentDialog,
  open: (id: string, opening: DocumentOpening) => void,
): void {
  const { elements, reader, tools } = dialog;
  const { skip, text, viewer } = elements;
  listenToPointer(dialog);
  listenToSheet(dialog);
  elementOf('document-close', HTMLElement).addEventListener('click', () => {
    closeDocument(dialog);
  });
  listenToCompare(dialog);
  skip.addEventListener('click', () => {
    tools.silence();
    if (reader.familyDocument != null && isLockedDocument(reader.familyDocument)) {
      openAsYourself(dialog, reader.familyDocument.id);
    } else {
      goOnReading(dialog, (id) => {
        open(id, { searchText: dialog.searchText });
      });
    }
  });
  text.addEventListener('click', (event) => {
    const personId = closestElement(event, '[data-person]')?.dataset.person;
    const placed = closestElement(event, '[data-places]');
    if (personId != null) {
      event.preventDefault();
      showPerson(dialog, personId);
    } else if (placed != null && selectedElements(text).length === 0) {
      showPlacedTexts(dialog, [placed]);
    }
  });
  listenToSelection(dialog);
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && isShown(viewer) && !isCovered()) {
        event.stopImmediatePropagation();
        closeDocument(dialog);
      }
    },
    true,
  );
}

function openAsYourself(dialog: DocumentDialog, id: string): void {
  openDocument(dialog, id, { isAsYourself: true }).catch(() => {
    showFailure(dialog.elements);
  });
}

async function openDocument(
  dialog: DocumentDialog,
  id: string,
  { isAsYourself = false, personId = '', searchText = '' }: Opening,
): Promise<void> {
  const written = family().documents.find((candidate) => candidate.id === id);
  if (written == null) {
    return;
  }
  const familyDocument = isAsYourself ? written : shownDocument(written);
  const { elements, reader } = dialog;
  const { sheets, skip, status, text, viewer } = elements;
  const openingNumber = dialog.openingNumber + 1;
  releasePictures(dialog);
  Object.assign(dialog, { focusBefore: focusedElement(), openingNumber, searchText });
  writeDocument(familyDocument);
  dialog.tools.show(familyDocument);
  showDocumentLevel(familyDocument);
  viewer.classList.remove('finished');
  skip.textContent = documentTexts.skip;
  status.textContent = documentTexts.opening;
  sheets.hidden = true;
  waitForPicture(viewer);
  viewer.hidden = false;
  openedWindow(WindowName.DOCUMENT, id);
  viewer.focus({ preventScroll: true });
  text.scrollTop = 0;
  reader.open(familyDocument);
  fadeIn(viewer, 320);
  const isLocked = isLockedDocument(familyDocument);
  viewer.classList.toggle('locked', isLocked);
  skip.hidden = isLocked ? !isLockedOnlyForOther(written) : familyDocument.passages.length === 0;
  elementOf('document-compare', HTMLElement).hidden = isLocked;
  if (isLocked) {
    showLocked(elements, isLockedOnlyForOther(written));
    return;
  }
  try {
    const passageIndex = personPassage(familyDocument, personId);
    await showSheets(dialog, familyDocument, { openingNumber, passageIndex });
  } catch {
    if (isStillOpen(dialog, openingNumber)) {
      reader.open(familyDocument);
      showFailure(elements);
    }
  }
}

function isStillOpen({ openingNumber, reader }: DocumentDialog, wantedNumber: number): boolean {
  return reader.familyDocument != null && openingNumber === wantedNumber;
}

function releasePictures(dialog: DocumentDialog): void {
  for (const image of dialog.images) {
    releasePicture(image);
  }
  Object.assign(dialog, { images: [] });
}

async function showSheets(
  dialog: DocumentDialog,
  familyDocument: FamilyDocument,
  { openingNumber, passageIndex }: SheetsOpening,
): Promise<void> {
  const { elements, images, reader } = dialog;
  const { passages, sheets } = familyDocument;
  const searched = searchedWords(dialog.searchText);
  const hit = documentHit(familyDocument, searched);
  const firstSheet = passages[hit?.place?.passageIndex ?? passageIndex]?.sheet ?? 0;
  for (const [index, { file }] of sheets.entries()) {
    const image = await loadedPicture(file);
    if (!isStillOpen(dialog, openingNumber)) {
      releasePicture(image);
      return;
    }
    images.push(image);
    if (index !== firstSheet) {
      continue;
    }
    elements.status.textContent = '';
    setPictureState(elements.viewer, PictureState.READY);
    reader.start(images);
    if (hit == null) {
      showPassage(reader, passageIndex);
    } else {
      showHit(dialog, hit, searched);
    }
  }
}

function showPassage(reader: DocumentReader, passageIndex: number): void {
  if (passageIndex > 0) {
    reader.goToPassage(passageIndex);
  }
}

function showFailure({ skip, status, viewer }: DocumentElements): void {
  Object.assign(status, { textContent: documentTexts.failure });
  Object.assign(skip, { hidden: false, textContent: documentTexts.tryAgain });
  viewer.classList.add('finished');
  setPictureState(viewer, PictureState.BROKEN);
}

function showHit(
  { elements, reader }: DocumentDialog,
  { part, place }: DocumentHit,
  searched: SearchedWords,
): void {
  const { skip, text, viewer } = elements;
  viewer.classList.add('finished');
  Object.assign(skip, { textContent: documentTexts.readAgain });
  if (place == null) {
    reader.skip();
  } else {
    const { lineIndex, passageIndex } = place;
    reader.showPlaces([{ firstLine: lineIndex, lastLine: lineIndex, passage: passageIndex }]);
  }
  chooseTextTab(tabOfPart[part]);
  showFoundText(text, searched, part);
}

function showLocked({ skip, status, viewer }: DocumentElements, isForOther: boolean): void {
  const { name } = personOf(viewState.rootId);
  elementOf('locked-note', HTMLElement).textContent = isForOther
    ? lockedAsText(name)
    : lockedTexts.note;
  Object.assign(skip, { textContent: documentTexts.openAsYourself });
  Object.assign(status, { textContent: '' });
  setPictureState(viewer, PictureState.READY);
}

function showPerson(dialog: DocumentDialog, id: string): void {
  closeWindow(WindowName.ARCHIVE);
  closeWindow(WindowName.SEARCH);
  closeDocument(dialog);
  pageAction('openPerson')(id);
  switch (viewState.view) {
    case ViewId.CANOPY:
    case ViewId.FAMILY:
    case ViewId.FAN:
      break;
    case ViewId.GENERATIONS:
      pageAction('selectPerson')(id);
      break;
    case ViewId.LINES:
    case ViewId.MAP:
    case ViewId.TREE_3D:
      break;
  }
}

function tapPicture(dialog: DocumentDialog, point: Point): void {
  const { reader, tools } = dialog;
  switch (reader.stage) {
    case ReadingStage.FINISHED: {
      const personId = reader.personAt(point);
      if (personId != null) {
        showPerson(dialog, personId);
      }
      break;
    }
    case ReadingStage.LOADING:
      break;
    case ReadingStage.READING:
      tools.silence();
      reader.skip();
      break;
  }
}

type DocumentDialog = {
  elements: DocumentElements;
  focusBefore: HTMLElement | null;
  images: SheetImage[];
  openingNumber: number;
  reader: DocumentReader;
  searchText: string;
  tools: TextTools;
};

type Opening = DocumentOpening & OwnView;

type OwnView = { isAsYourself?: boolean };

type SheetsOpening = { openingNumber: number; passageIndex: number };
