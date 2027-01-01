import type { Environment } from '#source/infrastructure/cloudflare';
import { copy } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { requireRate } from '#source/infrastructure/access';
import { isFileOpen } from '#source/infrastructure/documents';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanTextAt, numberOf } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import { successResponse } from '#source/infrastructure/responses';
import { DOCUMENT_PICTURES_PATH, KeyPrefix, RateName } from '#source/infrastructure/wire-format';

const KIND_LENGTH = 40;
const MAXIMUM_PICTURE_BYTE_COUNT = 8_000_000;
const MAXIMUM_PICTURE_UPLOAD_COUNT = 60;
const PICTURE_PATTERN = /^added-[\da-f-]{8,40}\/\d{1,2}$/u;
const pictureStarts = new Map([
  ['image/jpeg', /^\u00FF\u00D8\u00FF/u],
  ['image/webp', /^RIFF[\s\S]{4}WEBP/u],
]);
const START_BYTE_COUNT = 12;

export function handleDocumentPictures(
  environment: Environment,
  request: Request,
  pathname: string,
  email: string,
): Promise<Response> {
  const picture = pathname.slice(DOCUMENT_PICTURES_PATH.length + 1);
  if (PICTURE_PATTERN.test(picture)) {
    switch (request.method) {
      case 'GET':
        return sendPicture(environment, pathname, picture, email);
      case 'PUT':
        return receivePicture(environment, request, picture, email);
    }
  }
  throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.notFound);
}

function hasPictureStart(bytes: Uint8Array, kind: string): boolean {
  const start = String.fromCodePoint(...bytes.subarray(0, START_BYTE_COUNT));
  return pictureStarts.get(kind)?.test(start) === true;
}

async function receivePicture(
  environment: Environment,
  request: Request,
  picture: string,
  email: string,
): Promise<Response> {
  if (!isOwner(environment, email)) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.ownerOnly);
  }
  if (numberOf(request.headers.get('content-length')) > MAXIMUM_PICTURE_BYTE_COUNT) {
    throw new RefusalError(HttpStatus.TOO_LARGE, copy.text.pictureTooLarge);
  }
  await requireRate(environment, request, RateName.DOCUMENT_PICTURE, MAXIMUM_PICTURE_UPLOAD_COUNT);
  const kind = request.headers.get('content-type') ?? '';
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAXIMUM_PICTURE_BYTE_COUNT) {
    throw new RefusalError(HttpStatus.TOO_LARGE, copy.text.pictureTooLarge);
  }
  if (!hasPictureStart(bytes, kind)) {
    throw new RefusalError(HttpStatus.WRONG_KIND, copy.text.wrongPictureKind);
  }
  await environment.SUGESTOES.put(`${KeyPrefix.DOCUMENT_PICTURE}${picture}`, bytes.buffer, {
    metadata: { kind },
  });
  return successResponse({ picture });
}

async function sendPicture(
  environment: Environment,
  pathname: string,
  picture: string,
  email: string,
): Promise<Response> {
  const isOpen = await isFileOpen(environment, pathname, email);
  const { metadata, value } = isOpen
    ? await environment.SUGESTOES.getWithMetadata(
        `${KeyPrefix.DOCUMENT_PICTURE}${picture}`,
        'stream',
      )
    : { metadata: null, value: null };
  if (value == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.fileNotFound);
  }
  return new Response(value, {
    headers: {
      'cache-control': 'private, no-cache',
      'content-type': cleanTextAt(metadata, 'kind', KIND_LENGTH),
      'x-content-type-options': 'nosniff',
    },
  });
}
