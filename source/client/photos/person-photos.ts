import type { Portrait } from '#source/client/family/portrait';
import { canEditPerson } from '#source/client/access/edit-right';
import { isViewerLinked } from '#source/client/app/start-person';
import { Store } from '#source/client/app/store';
import { isViewer } from '#source/client/app/viewer';
import { findPerson, isGuest } from '#source/client/family/family-store';
import { PERSON_PHOTOS_PATH } from '#source/infrastructure/wire-format';

export const photoVersions = new Store<ReadonlyMap<string, string>>(new Map());

export function canChangePhoto(id: string): boolean {
  const isPerson = findPerson(id)?.isPlaceholder !== true;
  return isPerson && !isGuest() && (canEditPerson(id) || isOwnPhoto(id));
}

export function forgetPhoto(id: string): void {
  photoVersions.change(new Map([...photoVersions.current()].filter(([key]) => key !== id)));
}

export function hasPhoto(id: string): boolean {
  return photoVersions.current().has(id);
}

export function hasPicture(id: string): boolean {
  return hasPhoto(id) || shownPortrait(id) != null;
}

export function isOwnPhoto(id: string): boolean {
  return isViewerLinked() && isViewer(id);
}

export function photoAddress(id: string): string | null {
  const version = photoVersions.current().get(id);
  return version == null
    ? (shownPortrait(id)?.file ?? null)
    : `${PERSON_PHOTOS_PATH}/${encodeURIComponent(id)}?version=${encodeURIComponent(version)}`;
}

export function photoHtml(id: string): string {
  const address = photoAddress(id);
  return address == null
    ? ''
    : `<span class="person-photo" data-part="person-photo" style="background-image:url('${address}')"></span>`;
}

export function rememberPhoto({ personId, version }: PersonPhoto): void {
  photoVersions.change(new Map(photoVersions.current()).set(personId, version));
}

export function setPhotos(photos: ReadonlyArray<PersonPhoto>): void {
  photoVersions.change(new Map(photos.map(({ personId, version }) => [personId, version])));
}

export function shownPortrait(id: string): Portrait | null {
  return hasPhoto(id) ? null : (findPerson(id)?.portrait ?? null);
}

export type PersonPhoto = { personId: string; version: string };
