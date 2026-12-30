import type { PersonPhoto } from '#source/client/photos/person-photos';
import { callApi, listAt, textOrNull } from '#source/client/app/api-client';
import { isGuestPage } from '#source/client/app/guest-page';
import { apiTexts } from '#source/client/texts/api-texts';
import { valueAt } from '#source/infrastructure/json-values';
import { PERSON_PHOTOS_PATH } from '#source/infrastructure/wire-format';

const START_WAIT_IN_MILLISECONDS = 4000;

export async function loadPhotos(): Promise<ReadonlyArray<PersonPhoto>> {
  if (isGuestPage()) {
    return [];
  }
  const signal = AbortSignal.timeout(START_WAIT_IN_MILLISECONDS);
  const { body } = await callApi(PERSON_PHOTOS_PATH, { signal });
  return listAt(body, 'photos').flatMap((photo) => photoOrNull(photo) ?? []);
}

export async function removePhoto(personId: string): Promise<string | null> {
  const { failure } = await callApi(photoPath(personId), { method: 'DELETE' });
  return failure;
}

export async function sendPhoto(personId: string, picture: Blob): Promise<SentPhoto> {
  const { body, failure } = await callApi(photoPath(personId), {
    body: picture,
    headers: { 'content-type': picture.type },
    method: 'PUT',
  });
  const photo = photoOrNull(body);
  return photo == null
    ? { failure: failure ?? apiTexts.failure, photo: null }
    : { failure: null, photo };
}

function photoOrNull(value: unknown): PersonPhoto | null {
  const personId = textOrNull(valueAt(value, 'personId'));
  const version = textOrNull(valueAt(value, 'version'));
  return personId == null || version == null ? null : { personId, version };
}

function photoPath(personId: string): string {
  return `${PERSON_PHOTOS_PATH}/${encodeURIComponent(personId)}`;
}

type RefusedPhoto = { failure: string; photo: null };

type SentPhoto = RefusedPhoto | StoredPhoto;

type StoredPhoto = { failure: null; photo: PersonPhoto };
