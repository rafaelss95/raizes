import type { DocumentElements } from '#source/client/scenes/documents/document-page';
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
import { family } from '#source/client/family/family-store';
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
import { loadedPictures } from '#source/client/scenes/documents/sheet-pictures';
import { TextTools } from '#source/client/scenes/documents/text-tools';
import { documentTexts } from '#source/client/texts/documents-texts';

export function startDocuments(): void {
  const elements = documentElements();
  const reader = new DocumentReader(elements);
  const tools = new TextTools(elements.text, () => {
    reader.skip();
  });
  const dialog: DocumentDialog = { elements, focusBefore: null, openingNumber: 0, reader, tools };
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
}

function closeDocument(dialog: DocumentDialog): void {
  const { elements, focusBefore, reader, tools } = dialog;
  const { viewer } = elements;
  if (!isShown(viewer) || reader.familyDocument == null) {
    return;
  }
  reader.close();
  tools.silence();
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
    if (!reader.isReady && reader.familyDocument != null) {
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

async function openDocument(dialog: DocumentDialog, id: string): Promise<void> {
  const { documents } = family();
  const familyDocument = documents.find((candidate) => candidate.id === id);
  if (familyDocument == null) {
    return;
  }
  const { elements, reader } = dialog;
  const { sheets, skip, status, text, viewer } = elements;
  const openingNumber = dialog.openingNumber + 1;
  Object.assign(dialog, { focusBefore: focusedElement(), openingNumber });
  writeDocument(familyDocument);
  dialog.tools.show(familyDocument);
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
  const images = await loadedPictures(familyDocument.sheets);
  if (reader.familyDocument == null || dialog.openingNumber !== openingNumber) {
    return;
  }
  if (images == null) {
    showFailure(elements);
    return;
  }
  status.textContent = '';
  setPictureState(viewer, PictureState.READY);
  reader.start(images);
}

function showFailure({ skip, status, viewer }: DocumentElements): void {
  Object.assign(status, { textContent: documentTexts.failure });
  Object.assign(skip, { textContent: documentTexts.tryAgain });
  viewer.classList.add('finished');
  setPictureState(viewer, PictureState.BROKEN);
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
  openingNumber: number;
  reader: DocumentReader;
  tools: TextTools;
};
