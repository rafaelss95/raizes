import type { Person } from '#source/client/family/family-types';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName } from '#source/client/family/names';
import { escapedHtml } from '#source/client/page/dom';
import {
  canChangePhoto,
  hasPhoto,
  hasPicture,
  shownPortrait,
} from '#source/client/photos/person-photos';
import { LARGEST_ZOOM } from '#source/client/photos/photo-crop';
import { portraitLine } from '#source/client/photos/portrait-line';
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
  return `<div class="sheet-foot photo-foot">${remove}<label class="button field-label photo-choice primary">${text}${fileFieldHtml('')}</label></div>`;
}

export function cropBodyHtml(): string {
  return `<div aria-label="${photoTexts.cropLabel}" class="photo-stage" data-element="photo-stage" role="group" tabindex="0"><span aria-hidden="true" class="photo-ring"></span></div><label class="field-label photo-zoom"><span>${photoTexts.zoom}</span><input class="photo-zoom-bar" data-element="photo-zoom" max="${String(LARGEST_ZOOM)}" min="1" step="${String(ZOOM_STEP)}" type="range" value="1" /></label>${statusHtml(photoTexts.cropHint)}`;
}

export function cropFootHtml(): string {
  return `<div class="sheet-foot photo-foot"><button class="button" data-dismiss type="button">${photoTexts.cancel}</button><button class="button primary" data-save type="button">${photoTexts.send}</button></div>`;
}

export function panelPhotoHtml({ id, name }: Person): string {
  const canChange = canChangePhoto(id);
  const face = monogramHtml(id);
  if (!canChange && !hasPicture(id)) {
    return `<span class="panel-photo">${face}</span>`;
  }
  const mark = `<span class="photo-mark">${CAMERA_ICON}</span>`;
  const field = fileFieldHtml(changePhotoText(name, hasPhoto(id)));
  if (!hasPicture(id)) {
    return `<label class="panel-photo photo-choice">${face}${mark}${field}</label>`;
  }
  const view = `<button aria-label="${escapedHtml(seePhotoText(name))}" class="camera-button" data-element="open-photo" type="button">${face}</button>`;
  const camera = canChange ? `<label class="photo-camera">${mark}${field}</label>` : '';
  return `<span class="panel-photo">${view}${camera}</span>`;
}

export function photoBodyHtml({ id, name }: Person): string {
  const hint = canChangePhoto(id) ? photoTexts.privacy : '';
  return `<div class="photo-face">${monogramHtml(id)}</div><b class="photo-name">${escapedHtml(name)}</b>${portraitCreditHtml(id) ?? ''}${statusHtml(hint)}`;
}

export function removalFootHtml(id: string): string {
  return `<div class="sheet-foot photo-foot"><p class="photo-question">${escapedHtml(removeQuestionText(firstName(id)))}</p><button class="button danger" data-remove type="button">${photoTexts.remove}</button><button class="button" data-cancel type="button">${photoTexts.cancel}</button></div>`;
}

export function fileFieldHtml(label: string): string {
  const name = label.length === 0 ? '' : ` aria-label="${escapedHtml(label)}"`;
  return `<input accept="image/*"${name} class="photo-file" data-element="photo-file" type="file" />`;
}

function portraitCreditHtml(id: string): string | null {
  const portrait = shownPortrait(id);
  const line = portrait == null ? null : portraitLine(portrait);
  if (portrait == null || line == null) {
    return null;
  }
  const { address, detail } = portrait;
  const source =
    address == null
      ? ''
      : ` <a class="source-link" href="${escapedHtml(address)}" rel="noopener" target="_blank">${photoTexts.seeSource}</a>`;
  const more = detail == null ? '' : ` ${escapedHtml(detail)}`;
  return `<p class="hint" data-part="portrait-credit">${escapedHtml(line)}${more}${source}</p>`;
}

function statusHtml(text: string): string {
  return `<p aria-live="polite" class="hint" data-element="photo-status">${text}</p>`;
}
