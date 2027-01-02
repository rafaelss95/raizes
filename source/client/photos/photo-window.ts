import { loadRole } from '#source/client/access/access-client';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { findPerson } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import {
  canChangePhoto,
  forgetPhoto,
  hasPicture,
  isOwnPhoto,
  rememberPhoto,
} from '#source/client/photos/person-photos';
import { listenToPhotoFile } from '#source/client/photos/photo-file';
import {
  choiceFootHtml,
  cropBodyHtml,
  cropFootHtml,
  photoBodyHtml,
  removalFootHtml,
} from '#source/client/photos/photo-markup';
import { PhotoStage } from '#source/client/photos/photo-stage';
import { removePhoto, sendPhoto } from '#source/client/photos/photos-client';
import { loadedSource } from '#source/client/scenes/book/book-pictures';
import { photoTexts } from '#source/client/texts/photo-texts';
import { closeSheet, isSheetOpen, showSheet, startSheet } from '#source/client/windows/sheet';

const sheet = { element: 'photo-modal', name: WindowName.PHOTO };
const screen: PhotoScreen = { isBusy: false, openNumber: 0, personId: '', stage: null };

export function startPhoto(): void {
  const windowElement = elementOf(sheet.element, HTMLElement);
  registerPageActions({ changePhoto, openPhoto });
  startSheet(sheet, openPhoto);
  windowElement.addEventListener('click', ({ target }) => {
    const button = target instanceof Element ? target.closest('button') : null;
    if (button != null) {
      pressButton(button);
    }
  });
  listenToPhotoFile(windowElement, (file) => {
    openFile(file).catch(ignoreFailure);
  });
  windowElement.addEventListener('input', ({ target }) => {
    if (target instanceof HTMLInputElement && target.dataset.element === 'photo-zoom') {
      screen.stage?.zoomTo(target.valueAsNumber);
    }
  });
}

function changePhoto(personId: string, file: File): void {
  openPhoto(personId);
  openFile(file).catch(ignoreFailure);
}

function draw(): void {
  const person = findPerson(screen.personId);
  screen.stage = null;
  if (person == null || !(canChangePhoto(person.id) || hasPicture(person.id))) {
    closeSheet(sheet);
    return;
  }
  bodyElement().innerHTML = photoBodyHtml(person);
  footElement().innerHTML = choiceFootHtml(person.id) ?? '';
}

function bodyElement(): HTMLElement {
  return elementOf('photo-body', HTMLElement);
}

function footElement(): HTMLElement {
  return elementOf('photo-foot', HTMLElement);
}

function isCurrent(openNumber: number): boolean {
  return openNumber === screen.openNumber && isSheetOpen(sheet);
}

async function openFile(file: File): Promise<void> {
  const { openNumber } = screen;
  const address = URL.createObjectURL(file);
  const picture = await loadedSource(address);
  URL.revokeObjectURL(address);
  if (!isCurrent(openNumber)) {
    return;
  }
  if (picture == null || picture.naturalWidth === 0) {
    showStatus(photoTexts.unreadable, true);
    return;
  }
  picture.alt = '';
  picture.className = 'photo-picture';
  picture.draggable = false;
  bodyElement().innerHTML = cropBodyHtml();
  footElement().innerHTML = cropFootHtml();
  screen.stage = new PhotoStage(picture);
}

function openPhoto(personId: string): void {
  Object.assign(screen, { isBusy: false, openNumber: screen.openNumber + 1, personId });
  showSheet(sheet, personId);
  if (hasPicture(personId) || isOwnPhoto(personId) || canChangePhoto(personId)) {
    draw();
  }
  if (!canChangePhoto(personId)) {
    openForAdministrator(screen.openNumber).catch(ignoreFailure);
  }
}

async function openForAdministrator(openNumber: number): Promise<void> {
  await loadRole();
  if (isCurrent(openNumber)) {
    draw();
  }
}

function pressButton({ dataset }: HTMLButtonElement): void {
  if (screen.isBusy) {
    return;
  }
  if (dataset.askRemoval != null) {
    footElement().innerHTML = removalFootHtml(screen.personId);
  } else if (dataset.cancel != null) {
    draw();
  } else if (dataset.remove != null) {
    remove().catch(ignoreFailure);
  } else if (dataset.save != null) {
    save().catch(ignoreFailure);
  }
}

function redrawReopened(openNumber: number, personId: string): void {
  const isReopened = openNumber !== screen.openNumber && isSheetOpen(sheet);
  if (isReopened && screen.personId === personId && screen.stage == null) {
    draw();
  }
}

async function remove(): Promise<void> {
  const { openNumber, personId } = screen;
  startSending();
  const failure = await removePhoto(personId);
  if (failure == null) {
    forgetPhoto(personId);
  }
  showResult(openNumber, failure, photoTexts.removed);
  redrawReopened(openNumber, personId);
}

async function save(): Promise<void> {
  const { openNumber, personId, stage } = screen;
  startSending();
  const picture = (await stage?.jpeg()) ?? null;
  if (picture == null) {
    showResult(openNumber, photoTexts.unreadable, '');
    return;
  }
  const { failure, photo } = await sendPhoto(personId, picture);
  if (photo != null) {
    rememberPhoto(photo);
  }
  showResult(openNumber, failure, photoTexts.saved);
  redrawReopened(openNumber, personId);
}

function showResult(openNumber: number, failure: string | null, doneText: string): void {
  const isShown = isCurrent(openNumber);
  if (isShown) {
    screen.isBusy = false;
  }
  if (failure == null) {
    pageAction('render')(false);
    pageAction('renderPanel')();
    pageAction('showToast')(doneText);
    if (isShown) {
      closeSheet(sheet);
    }
  } else if (isShown) {
    showStatus(failure, true);
  } else {
    pageAction('showToast')(failure);
  }
}

function showStatus(text: string, isError: boolean): void {
  const status = elementOf('photo-status', HTMLElement);
  status.textContent = text;
  status.classList.toggle('error', isError);
}

function startSending(): void {
  screen.isBusy = true;
  showStatus(photoTexts.saving, false);
}

type PhotoScreen = {
  isBusy: boolean;
  openNumber: number;
  personId: string;
  stage: PhotoStage | null;
};
