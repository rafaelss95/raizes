import type { Person } from '#source/client/family/family-types';
import { monogramHtml } from '#source/client/family/monogram';
import { escapedHtml } from '#source/client/page/dom';
import { canChangePhoto, hasPhoto, hasPicture } from '#source/client/photos/person-photos';
import { changePhotoText, seePhotoText } from '#source/client/texts/photo-texts';

const CAMERA_ICON =
  '<svg aria-hidden="true" fill="none" height="13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="13"><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.200"/></svg>';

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

function fileFieldHtml(label: string): string {
  const name = label.length === 0 ? '' : ` aria-label="${escapedHtml(label)}"`;
  return `<input accept="image/*"${name} class="photo-file" data-element="photo-file" type="file" />`;
}
