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
import {
  documentElements,
  linePlaceOf,
  writeDocument,
} from '#source/client/scenes/documents/document-page';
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
import { TextTools } from '#source/client/scenes/documents/text-tools';
import { documentTexts, lockedAsText, lockedTexts } from '#source/client/texts/documents-texts';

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
  const open = (id: string): void => {
    openDocument(dialog, id).catch(() => {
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
      reader.readAgain();
    } else {
      reader.skip();
    }
  });
  text.addEventListener('click', (event) => {
    const personId = closestElement(event, '[data-person]')?.dataset.person;
    const line = closestElement(event, '.old-line');
    if (personId != null) {
      event.preventDefault();
      showPerson(dialog, personId);
    } else if (line != null) {
      reader.goToLine(linePlaceOf(line));
    }
  });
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

function openAsYourself(dialog: DocumentDialog, id: string): void {
  openDocument(dialog, id, true).catch(() => {
    showFailure(dialog.elements);
  });
}

async function openDocument(
  dialog: DocumentDialog,
  id: string,
  isAsYourself = false,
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
  skip.hidden = familyDocument.isLocked === true && !isLockedOnlyForOther(written);
  if (familyDocument.isLocked === true) {
    showLocked(elements, isLockedOnlyForOther(written));
    return;
  }
  try {
    await showSheets(dialog, familyDocument, openingNumber);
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
  openingNumber: number,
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
    }
  }
}

function showFailure({ skip, status, viewer }: DocumentElements): void {
  Object.assign(status, { textContent: documentTexts.failure });
  Object.assign(skip, { textContent: documentTexts.tryAgain });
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
