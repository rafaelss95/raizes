import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { requireRate } from '#source/infrastructure/access';
import { administratorOf } from '#source/infrastructure/administrators';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanJpeg } from '#source/infrastructure/jpeg-photo';
import { cleanText, numberOf, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { linkedPersonId } from '#source/infrastructure/stored-profiles';
import { KeyPrefix, PERSON_PHOTOS_PATH, RateName } from '#source/infrastructure/wire-format';

const MAXIMUM_PHOTO_BYTE_COUNT = 400_000;
const MAXIMUM_PHOTO_UPLOAD_COUNT = 40;
const PERSON_ID_PATTERN = /^[\w-]{1,80}$/u;
const PHOTO_KIND = 'image/jpeg';
const VERSION_LENGTH = 40;

export function handlePersonPhotos(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  switch (request.method) {
    case 'DELETE':
      return deletePhoto(environment, photoOwnerId(pathname), email);
    case 'GET':
      return showPersonPhotos(environment, request, pathname);
    case 'PUT':
      return receivePhoto(environment, request, photoOwnerId(pathname), email);
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

export function showPersonPhotos(
  environment: Environment,
  request: Request,
  pathname: string,
): Promise<Response> {
  return pathname === PERSON_PHOTOS_PATH
    ? listPhotos(environment)
    : sendPhoto(environment, request, photoOwnerId(pathname));
}

async function deletePhoto(
  environment: Environment,
  personId: string,
  email: string,
): Promise<Response> {
  await requirePhotoRight(environment, personId, email);
  await environment.SUGESTOES.delete(photoKey(personId));
  return successResponse({ personId });
}

async function listPhotos(environment: Environment): Promise<Response> {
  const keys = await storedKeys(environment, KeyPrefix.PERSON_PHOTO);
  return successResponse({
    photos: keys.map(({ metadata, name }) => ({
      personId: name.slice(KeyPrefix.PERSON_PHOTO.length),
      version: versionIn(metadata),
    })),
  });
}

function photoKey(personId: string): string {
  return `${KeyPrefix.PERSON_PHOTO}${personId}`;
}

function photoOwnerId(pathname: string): string {
  const personId = pathname.slice(PERSON_PHOTOS_PATH.length + 1);
  if (!PERSON_ID_PATTERN.test(personId)) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
  }
  return personId;
}

async function receivePhoto(
  environment: Environment,
  request: Request,
  personId: string,
  email: string,
): Promise<Response> {
  await requirePhotoRight(environment, personId, email);
  if (request.headers.get('content-type') !== PHOTO_KIND) {
    throw new RefusalError(HttpStatus.WRONG_KIND, copy.text.wrongPhotoKind);
  }
  if (numberOf(request.headers.get('content-length')) > MAXIMUM_PHOTO_BYTE_COUNT) {
    throw new RefusalError(HttpStatus.TOO_LARGE, copy.text.photoTooLarge);
  }
  await requireRate(environment, request, RateName.PERSON_PHOTO, MAXIMUM_PHOTO_UPLOAD_COUNT);
  const sent = new Uint8Array(await request.arrayBuffer());
  if (sent.length > MAXIMUM_PHOTO_BYTE_COUNT) {
    throw new RefusalError(HttpStatus.TOO_LARGE, copy.text.photoTooLarge);
  }
  const photo = cleanJpeg(sent);
  if (photo == null) {
    throw new RefusalError(HttpStatus.WRONG_KIND, copy.text.wrongPhotoKind);
  }
  const version = crypto.randomUUID();
  await environment.SUGESTOES.put(photoKey(personId), photo.buffer, { metadata: { version } });
  return successResponse({ personId, version });
}

async function requirePhotoRight(
  environment: Environment,
  personId: string,
  email: string,
): Promise<void> {
  const [linkedId, administrator] = await Promise.all([
    linkedPersonId(environment, email),
    administratorOf(environment, email),
  ]);
  const isAllowed =
    linkedId === personId ||
    (administrator?.permissions.canEdit === true && administrator.reaches(personId));
  if (!isAllowed) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.text.photoOfAnother);
  }
}

async function sendPhoto(
  environment: Environment,
  request: Request,
  personId: string,
): Promise<Response> {
  const { metadata, value } = await environment.SUGESTOES.getWithMetadata(
    photoKey(personId),
    'stream',
  );
  if (value == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.fileNotFound);
  }
  const isCurrent = new URL(request.url).searchParams.get('version') === versionIn(metadata);
  return new Response(value, {
    headers: {
      'cache-control': isCurrent ? 'private, max-age=604800, immutable' : 'no-store',
      'content-type': PHOTO_KIND,
      'x-content-type-options': 'nosniff',
    },
  });
}

function versionIn(metadata: unknown): string {
  return cleanText(valueAt(metadata, 'version'), VERSION_LENGTH);
}
