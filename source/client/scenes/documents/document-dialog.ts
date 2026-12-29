import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import {
  closedWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { startDismissal } from '#source/client/dialogs/dialog-dismissal';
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
import { documentListHtml } from '#source/client/scenes/documents/document-cards';
import {
  documentElements,
  linePlaceOf,
  writeDocument,
} from '#source/client/scenes/documents/document-page';
import { DocumentReader } from '#source/client/scenes/documents/document-reader';
import {
  PictureState,
  setPictureState,
  startThumbnails,
  waitForPicture,
} from '#source/client/scenes/documents/picture-state';
import { loadedPictures } from '#source/client/scenes/documents/sheet-pictures';
import { documentTexts } from '#source/client/texts/documents-texts';

export function startDocuments(): void {
  const elements = documentElements();
  const dialog: DocumentDialog = {
    elements,
    focusBefore: null,
    openingNumber: 0,
    reader: new DocumentReader(elements),
  };
  const open = (id: string): void => {
    openDocument(dialog, id).catch(() => {
      showFailure(elements);
    });
  };
  registerPageActions({ openDocument: open, openDocumentList });
  registerWindow(WindowName.DOCUMENT, {
    close: () => {
      closeDocument(dialog);
    },
    open,
  });
  registerWindow(WindowName.DOCUMENTS, { close: closeDocumentList, open: openDocumentList });
  listenToViewer(dialog, open);
  listenToCards(open);
  startThumbnails();
}

function closeDocument(dialog: DocumentDialog): void {
  const { elements, focusBefore, reader } = dialog;
  const { viewer } = elements;
  if (!isShown(viewer) || reader.familyDocument == null) {
    return;
  }
  reader.close();
  closedWindow(WindowName.DOCUMENT);
  fadeOut(viewer, 240, () => {
    if (reader.familyDocument == null) {
      viewer.hidden = true;
    }
  });
  returnFocus(focusBefore);
}

function closeDocumentList(): void {
  documentList().hidden = true;
  closedWindow(WindowName.DOCUMENTS);
}

function documentList(): HTMLElement {
  return elementOf('documents-modal', HTMLElement);
}

function listenToCards(open: (id: string) => void): void {
  const list = documentList();
  const openCard = (event: MouseEvent): boolean => {
    const id = closestElement(event, '[data-document]')?.dataset.document;
    if (id == null) {
      return false;
    }
    open(id);
    return true;
  };
  elementOf('person-panel', HTMLElement).addEventListener('click', (event) => {
    openCard(event);
  });
  list.addEventListener('click', (event) => {
    if (openCard(event)) {
      closeDocumentList();
    }
  });
  startDismissal(list, closeDocumentList);
}

function listenToSheet(dialog: DocumentDialog): void {
  const { elements, reader } = dialog;
  const { canvas } = elements;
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
  const { elements, reader } = dialog;
  const { skip, text, viewer } = elements;
  listenToSheet(dialog);
  elementOf('document-close', HTMLElement).addEventListener('click', () => {
    closeDocument(dialog);
  });
  skip.addEventListener('click', () => {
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
      if (event.key === 'Escape' && isShown(viewer)) {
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
  const { skip, status, text, viewer } = elements;
  const openingNumber = dialog.openingNumber + 1;
  Object.assign(dialog, { focusBefore: focusedElement(), openingNumber });
  writeDocument(familyDocument);
  viewer.classList.remove('finished');
  skip.textContent = documentTexts.skip;
  status.textContent = documentTexts.opening;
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

function openDocumentList(): void {
  elementOf('documents-body', HTMLElement).innerHTML = documentListHtml();
  documentList().hidden = false;
  openedWindow(WindowName.DOCUMENTS);
}

function showFailure({ skip, status, viewer }: DocumentElements): void {
  Object.assign(status, { textContent: documentTexts.failure });
  Object.assign(skip, { textContent: documentTexts.tryAgain });
  viewer.classList.add('finished');
  setPictureState(viewer, PictureState.BROKEN);
}

function showPerson(dialog: DocumentDialog, id: string): void {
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
      break;
  }
}

type DocumentDialog = {
  elements: DocumentElements;
  focusBefore: HTMLElement | null;
  openingNumber: number;
  reader: DocumentReader;
};
