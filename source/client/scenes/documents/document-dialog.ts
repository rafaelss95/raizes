import type { FamilyDocument } from '#source/client/family/family-types';
import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import type { SheetImage } from '#source/client/scenes/documents/sheet-pictures';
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
import {
  PictureState,
  setPictureState,
  waitForPicture,
} from '#source/client/scenes/documents/picture-state';
import {
  loadedPicture,
  releasePicture,
  startPictureDecoder,
} from '#source/client/scenes/documents/sheet-pictures';
import {
  isLockedOnlyForOther,
  shownDocument,
} from '#source/client/scenes/documents/shown-documents';
import {
  clearMarkedTexts,
  markTexts,
  personPassage,
  placesOf,
  pointTexts,
  selectedElements,
} from '#source/client/scenes/documents/text-places';
import { TextTools } from '#source/client/scenes/documents/text-tools';
import { documentTexts, lockedAsText, lockedTexts } from '#source/client/texts/documents-texts';

const SELECTION_WAIT_IN_MILLISECONDS = 350;

export function startDocuments(): void {
  startPictureDecoder();
  const elements = documentElements();
  const reader = new DocumentReader(elements);
  const tools = new TextTools(elements.text, () => {
    reader.skip();
  });
  const dialog: DocumentDialog = {
    elements,
    focusBefore: null,
    images: [],
    openingNumber: 0,
    reader,
    tools,
  };
  const open = (id: string, personId = ''): void => {
    openDocument(dialog, id, { personId }).catch(() => {
      showFailure(elements);
    });
  };
  registerPageActions({ openDocument: open });
  registerWindow(WindowName.DOCUMENT, {
    close: () => {
      closeDocument(dialog);
    },
    open,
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

function isCorrecting(): boolean {
  return openWindows().has(WindowName.CORRECTION);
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
      const personId = reader.isFinished ? reader.personAt(point) : null;
      if (personId != null) {
        showPerson(dialog, personId);
      } else if (reader.isReady && !reader.isFinished) {
        reader.skip();
      }
    },
  });
  new ResizeObserver(() => {
    reader.measure();
  }).observe(canvas);
}

function listenToViewer(dialog: DocumentDialog, open: (id: string) => void): void {
  const { elements, reader, tools } = dialog;
  const { skip, text, viewer } = elements;
  listenToPointer(dialog);
  listenToSheet(dialog);
  elementOf('document-close', HTMLElement).addEventListener('click', () => {
    closeDocument(dialog);
  });
  skip.addEventListener('click', () => {
    tools.silence();
    if (reader.familyDocument?.isLocked === true) {
      openAsYourself(dialog, reader.familyDocument.id);
    } else if (!reader.isReady && reader.familyDocument != null) {
      open(reader.familyDocument.id);
    } else if (reader.isFinished) {
      clearMarkedTexts(text);
      reader.readAgain();
    } else {
      reader.skip();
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
      if (event.key === 'Escape' && isShown(viewer) && !isCorrecting()) {
        event.stopImmediatePropagation();
        closeDocument(dialog);
      }
    },
    true,
  );
}

function listenToPointer({ elements, reader }: DocumentDialog): void {
  const { canvas, text } = elements;
  canvas.addEventListener('pointermove', ({ buttons, offsetX, offsetY, pointerType }) => {
    if (pointerType !== 'mouse') {
      return;
    }
    const point = { x: offsetX, y: offsetY };
    reader.pointAt(buttons === 0 ? point : null);
    pointTexts(text, reader.isFinished && buttons === 0 ? reader.lineAt(point) : null);
  });
  canvas.addEventListener('pointerleave', () => {
    reader.pointAt(null);
    pointTexts(text, null);
  });
}

function listenToSelection(dialog: DocumentDialog): void {
  const { text, viewer } = dialog.elements;
  let changeCount = 0;
  document.addEventListener('selectionchange', () => {
    changeCount += 1;
    const change = changeCount;
    setTimeout(() => {
      const isSettled = change === changeCount && isShown(viewer);
      const selected = isSettled ? selectedElements(text) : [];
      if (selected.length > 0) {
        showPlacedTexts(dialog, selected);
      }
    }, SELECTION_WAIT_IN_MILLISECONDS);
  });
}

function openAsYourself(dialog: DocumentDialog, id: string): void {
  openDocument(dialog, id, { isAsYourself: true }).catch(() => {
    showFailure(dialog.elements);
  });
}

async function openDocument(
  dialog: DocumentDialog,
  id: string,
  { isAsYourself = false, personId = '' }: Opening,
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
  Object.assign(dialog, { focusBefore: focusedElement(), openingNumber });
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
  viewer.classList.toggle('locked', familyDocument.isLocked === true);
  const isLocked = familyDocument.isLocked === true;
  skip.hidden = isLocked ? !isLockedOnlyForOther(written) : familyDocument.passages.length === 0;
  if (familyDocument.isLocked === true) {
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
  { sheets }: FamilyDocument,
  { openingNumber, passageIndex }: SheetsOpening,
): Promise<void> {
  const { elements, images, reader } = dialog;
  for (const [index, { file }] of sheets.entries()) {
    const image = await loadedPicture(file);
    if (!isStillOpen(dialog, openingNumber)) {
      releasePicture(image);
      return;
    }
    images.push(image);
    if (index === 0) {
      elements.status.textContent = '';
      setPictureState(elements.viewer, PictureState.READY);
      reader.start(images);
      if (passageIndex > 0) {
        reader.goToPassage(passageIndex);
      }
    }
  }
}

function showFailure({ skip, status, viewer }: DocumentElements): void {
  Object.assign(status, { textContent: documentTexts.failure });
  Object.assign(skip, { hidden: false, textContent: documentTexts.tryAgain });
  viewer.classList.add('finished');
  setPictureState(viewer, PictureState.BROKEN);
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

function showPlacedTexts(
  { elements, reader, tools }: DocumentDialog,
  placed: ReadonlyArray<HTMLElement>,
): void {
  tools.silence();
  markTexts(elements.text, placed);
  reader.showPlaces(placesOf(placed));
}

function showPerson(dialog: DocumentDialog, id: string): void {
  closeWindow(WindowName.ARCHIVE);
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
      break;
  }
}

type DocumentDialog = {
  elements: DocumentElements;
  focusBefore: HTMLElement | null;
  images: SheetImage[];
  openingNumber: number;
  reader: DocumentReader;
  tools: TextTools;
};

type Opening = { isAsYourself?: boolean; personId?: string };

type SheetsOpening = { openingNumber: number; passageIndex: number };
