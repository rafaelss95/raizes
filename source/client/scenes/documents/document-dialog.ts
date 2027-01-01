import type { DocumentOpening } from '#source/client/app/page-actions';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { DocumentElements } from '#source/client/scenes/documents/document-page';
import type { SheetImage } from '#source/client/scenes/documents/sheet-pictures';
import {
  closedWindow,
  closeWindow,
  openedWindow,
  registerWindow,
  WindowName,
} from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ViewId, viewState } from '#source/client/app/view-state';
import { isLockedDocument } from '#source/client/family/document-access';
import { family, personOf } from '#source/client/family/family-store';
import { meetDocument } from '#source/client/family/met-documents';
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
import { isCovered } from '#source/client/scenes/documents/covered-document';
import {
  showDocumentLevel,
  startDocumentLevel,
} from '#source/client/scenes/documents/document-level';
import { documentElements, writeDocument } from '#source/client/scenes/documents/document-page';
import { DocumentReader } from '#source/client/scenes/documents/document-reader';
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
import { goToStart, readingStart } from '#source/client/scenes/documents/reading-start';
import {
  loadedPicture,
  releasePicture,
  startPictureDecoder,
} from '#source/client/scenes/documents/sheet-pictures';
import { listenToTurns } from '#source/client/scenes/documents/sheet-turns';
import {
  isLockedOnlyForOther,
  shownDocument,
} from '#source/client/scenes/documents/shown-documents';
import { personPassage, selectedElements } from '#source/client/scenes/documents/text-places';
import { TextTools } from '#source/client/scenes/documents/text-tools';
import { documentTexts, lockedAsText, lockedTexts } from '#source/client/texts/documents-texts';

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
  open: (id: string, opening: Opening) => void,
): void {
  const { elements, reader, tools } = dialog;
  const { skip, text, viewer } = elements;
  listenToPointer(dialog);
  listenToSheet(dialog);
  listenToTurns(dialog, (id, isFromEnd) => {
    open(id, { isFromEnd, searchText: dialog.searchText });
  });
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
  { isAsYourself = false, isFromEnd = false, personId = '', searchText = '' }: Opening,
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
  Object.assign(dialog, {
    focusBefore: isShown(viewer) ? dialog.focusBefore : focusedElement(),
    openingNumber,
    searchText,
  });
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
  meetDocument(id);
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
  const passageIndex = personPassage(familyDocument, personId);
  await showSheetsOrFailure(dialog, familyDocument, { isFromEnd, openingNumber, passageIndex });
}

async function showSheetsOrFailure(
  dialog: DocumentDialog,
  familyDocument: FamilyDocument,
  opening: SheetsOpening,
): Promise<void> {
  try {
    await showSheets(dialog, familyDocument, opening);
  } catch {
    if (isStillOpen(dialog, opening.openingNumber)) {
      dialog.reader.open(familyDocument);
      showFailure(dialog.elements);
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
  { isFromEnd, openingNumber, passageIndex }: SheetsOpening,
): Promise<void> {
  const { elements, images, reader } = dialog;
  const { searchText } = dialog;
  const start = readingStart(familyDocument, { isFromEnd, passageIndex, searchText });
  for (const [index, { file }] of familyDocument.sheets.entries()) {
    const image = await loadedPicture(file);
    if (!isStillOpen(dialog, openingNumber)) {
      releasePicture(image);
      return;
    }
    images.push(image);
    if (index !== start.sheetIndex) {
      continue;
    }
    elements.status.textContent = '';
    setPictureState(elements.viewer, PictureState.READY);
    reader.start(images);
    goToStart(dialog, start);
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

type OwnView = { isAsYourself?: boolean; isFromEnd?: boolean };

type SheetsOpening = { isFromEnd: boolean; openingNumber: number; passageIndex: number };
