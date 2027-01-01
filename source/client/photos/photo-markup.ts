import type { Person } from '#source/client/family/family-types';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import { canChangePhoto, hasPhoto } from '#source/client/photos/person-photos';
import { LARGEST_ZOOM } from '#source/client/photos/photo-crop';
import {
  changePhotoText,
  photoTexts,
  removeQuestionText,
  seePhotoText,
} from '#source/client/texts/photo-texts';

const CAMERA_ICON =
  '<svg aria-hidden="true" fill="none" height="13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="13"><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.200"/></svg>';
const ZOOM_STEP = 0.01;

export function choiceFootHtml(id: string): string | null {
  if (!canChangePhoto(id)) {
    return null;
  }
  const remove = hasPhoto(id)
    ? `<button class="button" data-ask-removal type="button">${photoTexts.remove}</button>`
    : '';
  const text = hasPhoto(id) ? photoTexts.change : photoTexts.choose;
  return `<div class="sheet-foot photo-foot">${remove}<label class="button field-label photo-choice primary">${text}<input accept="image/*" data-element="photo-file" type="file" /></label></div>`;
}

export function cropBodyHtml(): string {
  return `<div aria-label="${photoTexts.cropLabel}" class="photo-stage" data-element="photo-stage" role="group" tabindex="0"><span aria-hidden="true" class="photo-ring"></span></div><label class="field-label photo-zoom"><span>${photoTexts.zoom}</span><input data-element="photo-zoom" max="${String(LARGEST_ZOOM)}" min="1" step="${String(ZOOM_STEP)}" type="range" value="1" /></label>${statusHtml(photoTexts.cropHint)}`;
}

export function cropFootHtml(): string {
  return `<div class="sheet-foot photo-foot"><button class="button" data-cancel type="button">${photoTexts.cancel}</button><button class="button primary" data-save type="button">${photoTexts.send}</button></div>`;
}

export function panelPhotoHtml({ id, name }: Person): string {
  const canChange = canChangePhoto(id);
  const face = monogramHtml(id);
  if (!canChange && !hasPhoto(id)) {
    return `<span class="panel-photo">${face}</span>`;
  }
  const label = canChange ? changePhotoText(name, hasPhoto(id)) : seePhotoText(name);
  const icon = canChange ? `<span class="photo-mark">${CAMERA_ICON}</span>` : '';
  return `<button aria-label="${escapedHtml(label)}" class="camera-button panel-photo" data-element="open-photo" type="button">${face}${icon}</button>`;
}

export function photoBodyHtml({ id, name }: Person): string {
  const hint = canChangePhoto(id) ? photoTexts.privacy : '';
  return `<div class="photo-face">${monogramHtml(id)}</div><b class="photo-name">${escapedHtml(name)}</b>${statusHtml(hint)}`;
}

export function removalFootHtml(id: string): string {
  return `<div class="sheet-foot photo-foot"><p>${escapedHtml(removeQuestionText(firstName(id)))}</p><button class="button" data-cancel type="button">${photoTexts.cancel}</button><button class="button danger" data-remove type="button">${photoTexts.remove}</button></div>`;
}

function statusHtml(text: string): string {
  return `<p aria-live="polite" class="hint" data-element="photo-status">${text}</p>`;
}
