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
} from '#source/client/scenes/camera/window-motion';
import { isCovered } from '#source/client/scenes/documents/covered-document';
import {
  showDocumentLevel,
  startDocumentLevel,
} from '#source/client/scenes/documents/document-level';
import {
  documentElements,
  followText,
  showSheetPlace,
  writeDocument,
} from '#source/client/scenes/documents/document-page';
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
  const reader = new DocumentReader(elements.canvas, (progress) => {
    followText(elements, progress);
    if (reader.familyDocument != null) {
      showSheetPlace(elements, reader.familyDocument, progress.sheetIndex);
    }
  });
  const tools = new TextTools(elements.text, reader);
  const windowElement: DocumentWindow = {
    elements,
    focusBefore: null,
    images: [],
    openingNumber: 0,
    reader,
    searchText: '',
    tools,
  };
  const open = (id: string, opening: DocumentOpening = {}): void => {
    openDocument(windowElement, id, opening).catch(() => showFailure(elements));
  };
  registerPageActions({ openDocument: open });
  registerWindow(WindowName.DOCUMENT, {
    close: () => closeDocument(windowElement),
    open: (id) => open(id),
  });
  listenToViewer(windowElement, open);
  startDocumentLevel();
}

function closeDocument(windowElement: DocumentWindow): void {
  const { elements, focusBefore, reader, tools } = windowElement;
  const { viewer } = elements;
  if (!isShown(viewer) || reader.familyDocument == null) {
    return;
  }
  reader.close();
  tools.silence();
  releasePictures(windowElement);
  closedWindow(WindowName.DOCUMENT);
  fadeOut(viewer, 240, () => {
    if (reader.familyDocument == null) {
      viewer.hidden = true;
    }
  });
  returnFocus(focusBefore);
}

function listenToSheet(windowElement: DocumentWindow): void {
  const { elements, reader } = windowElement;
  const { canvas } = elements;
  addCameraGestures(canvas, {
    camera: () => reader.camera,
    change: (camera) => reader.moveTo(camera),
    limits: () => reader.limits(),
    tap: (point) => tapPicture(windowElement, point),
  });
  new ResizeObserver(() => reader.measure()).observe(canvas);
}

function listenToCompare({ reader, tools }: DocumentWindow): void {
  elementOf('document-compare', HTMLElement).addEventListener('click', () => {
    tools.silence();
    reader.skip();
    pageAction('openCompare')(reader.familyDocument?.id);
  });
}

function listenToViewer(
  windowElement: DocumentWindow,
  open: (id: string, opening: Opening) => void,
): void {
  const { elements, reader, tools } = windowElement;
  const { skip, text, viewer } = elements;
  listenToPointer(windowElement);
  listenToSheet(windowElement);
  listenToTurns(windowElement, (id, isFromEnd) =>
    open(id, { isFromEnd, searchText: windowElement.searchText }),
  );
  elementOf('document-close', HTMLElement).addEventListener('click', () =>
    closeDocument(windowElement),
  );
  listenToCompare(windowElement);
  skip.addEventListener('click', () => {
    tools.silence();
    if (reader.familyDocument != null && isLockedDocument(reader.familyDocument)) {
      openAsYourself(windowElement, reader.familyDocument.id);
    } else {
      goOnReading(windowElement, (id) => open(id, { searchText: windowElement.searchText }));
    }
  });
  text.addEventListener('click', (event) => {
    const personId = closestElement(event, '[data-person]')?.dataset.person;
    const placed = closestElement(event, '[data-places]');
    if (personId != null) {
      event.preventDefault();
      showPerson(windowElement, personId);
    } else if (placed != null && selectedElements(text).length === 0) {
      showPlacedTexts(windowElement, [placed]);
    }
  });
  listenToSelection(windowElement);
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && isShown(viewer) && !isCovered()) {
        event.stopImmediatePropagation();
        closeDocument(windowElement);
      }
    },
    true,
  );
}

function openAsYourself(windowElement: DocumentWindow, id: string): void {
  openDocument(windowElement, id, { isAsYourself: true }).catch(() =>
    showFailure(windowElement.elements),
  );
}

async function openDocument(
  windowElement: DocumentWindow,
  id: string,
  { isAsYourself = false, isFromEnd = false, personId = '', searchText = '' }: Opening,
): Promise<void> {
  const written = family().documents.find((candidate) => candidate.id === id);
  if (written == null) {
    return;
  }
  const familyDocument = isAsYourself ? written : shownDocument(written);
  const { elements, reader } = windowElement;
  const { sheets, skip, status, text, viewer } = elements;
  const openingNumber = windowElement.openingNumber + 1;
  releasePictures(windowElement);
  Object.assign(windowElement, {
    focusBefore: isShown(viewer) ? windowElement.focusBefore : focusedElement(),
    openingNumber,
    searchText,
  });
  writeDocument(familyDocument);
  windowElement.tools.show(familyDocument);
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
  await showSheetsOrFailure(windowElement, familyDocument, {
    isFromEnd,
    openingNumber,
    passageIndex,
  });
}

async function showSheetsOrFailure(
  windowElement: DocumentWindow,
  familyDocument: FamilyDocument,
  opening: SheetsOpening,
): Promise<void> {
  try {
    await showSheets(windowElement, familyDocument, opening);
  } catch {
    if (isStillOpen(windowElement, opening.openingNumber)) {
      windowElement.reader.open(familyDocument);
      showFailure(windowElement.elements);
    }
  }
}

function isStillOpen({ openingNumber, reader }: DocumentWindow, wantedNumber: number): boolean {
  return reader.familyDocument != null && openingNumber === wantedNumber;
}

function releasePictures(windowElement: DocumentWindow): void {
  for (const images of windowElement.images) {
    releasePicture(images);
  }
  Object.assign(windowElement, { images: [] });
}

async function showSheets(
  windowElement: DocumentWindow,
  familyDocument: FamilyDocument,
  { isFromEnd, openingNumber, passageIndex }: SheetsOpening,
): Promise<void> {
  const { elements, images, reader } = windowElement;
  const { searchText } = windowElement;
  const start = readingStart(familyDocument, {
    isFromEnd,
    passageIndex,
    searchText,
  });
  for (const [index, { file }] of familyDocument.sheets.entries()) {
    const sheetImages = await loadedPicture(file);
    if (!isStillOpen(windowElement, openingNumber)) {
      releasePicture(sheetImages);
      return;
    }
    images.push(sheetImages);
    if (index !== start.sheetIndex) {
      continue;
    }
    elements.status.textContent = '';
    setPictureState(elements.viewer, PictureState.READY);
    reader.start(images);
    goToStart(windowElement, start);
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

function showPerson(windowElement: DocumentWindow, id: string): void {
  closeWindow(WindowName.ARCHIVE);
  closeWindow(WindowName.SEARCH);
  closeDocument(windowElement);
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

function tapPicture(windowElement: DocumentWindow, point: Point): void {
  const { reader, tools } = windowElement;
  switch (reader.stage) {
    case ReadingStage.FINISHED: {
      const personId = reader.personAt(point);
      if (personId != null) {
        showPerson(windowElement, personId);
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

type DocumentWindow = {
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

type SheetsOpening = {
  isFromEnd: boolean;
  openingNumber: number;
  passageIndex: number;
};
