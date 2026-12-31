import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { copy, fileTooLargeText } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { requireRate } from '#source/infrastructure/access';
import {
  BYTES_IN_A_MEGABYTE,
  isAttachmentKind,
  MAXIMUM_ATTACHMENT_COUNT,
  MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
} from '#source/infrastructure/attachment-limits';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, decodedText, numberOf, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import {
  FILE_NAME_HEADER,
  KeyPrefix,
  RateName,
  wireFields,
} from '#source/infrastructure/wire-format';

const ATTACHMENT_ID_LENGTH = 36;
const ATTACHMENT_ID_PATTERN = /^[0-9a-f-]{36}$/u;
const FILE_KIND_LENGTH = 40;
const FILE_NAME_LENGTH = 120;
const MAXIMUM_ATTACHMENT_UPLOAD_COUNT = 30;

export function attachmentIdsOf(record: JsonRecord): ReadonlyArray<string> {
  const files = valueAt(record, wireFields.files);
  return (Array.isArray(files) ? (files as ReadonlyArray<unknown>) : []).map((file) =>
    cleanText(valueAt(file, wireFields.id), ATTACHMENT_ID_LENGTH),
  );
}

export function attachmentsFrom(files: unknown): ReadonlyArray<JsonRecord> {
  if (!Array.isArray(files)) {
    return [];
  }
  const attachments: JsonRecord[] = [];
  for (const file of files.slice(0, MAXIMUM_ATTACHMENT_COUNT) as ReadonlyArray<unknown>) {
    const id = cleanText(valueAt(file, wireFields.id), ATTACHMENT_ID_LENGTH);
    if (!ATTACHMENT_ID_PATTERN.test(id)) {
      continue;
    }
    attachments.push({
      [wireFields.id]: id,
      [wireFields.name]: cleanText(valueAt(file, wireFields.name), FILE_NAME_LENGTH),
      [wireFields.size]: numberOf(valueAt(file, wireFields.size)),
      [wireFields.kind]: cleanText(valueAt(file, wireFields.kind), FILE_KIND_LENGTH),
    });
  }
  return attachments;
}

export async function receiveAttachment(
  environment: Environment,
  request: Request,
): Promise<Response> {
  const size = numberOf(request.headers.get('content-length'));
  const [kind = ''] = (request.headers.get('content-type') ?? '').split(';');
  const fileKind = kind.toLowerCase();
  if (!isAttachmentKind(fileKind)) {
    throw new RefusalError(HttpStatus.WRONG_KIND, copy.text.wrongFileKind);
  }
  if (size === 0 || request.body == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.emptyFile);
  }
  if (size > MAXIMUM_ATTACHMENT_MEGABYTE_COUNT * BYTES_IN_A_MEGABYTE) {
    throw new RefusalError(
      HttpStatus.TOO_LARGE,
      fileTooLargeText(MAXIMUM_ATTACHMENT_MEGABYTE_COUNT),
    );
  }
  await requireRate(environment, request, RateName.ATTACHMENT, MAXIMUM_ATTACHMENT_UPLOAD_COUNT);
  const id = crypto.randomUUID();
  const name =
    cleanText(decodedText(request.headers.get(FILE_NAME_HEADER)) ?? '', FILE_NAME_LENGTH) ||
    copy.text.defaultFileName;
  await environment.SUGESTOES.put(`${KeyPrefix.ATTACHMENT}${id}`, request.body, {
    metadata: {
      [wireFields.createdAt]: new Date().toISOString(),
      [wireFields.name]: name,
      [wireFields.kind]: fileKind,
    },
  });
  return successResponse({ [wireFields.id]: id });
}

export async function sendAttachment(environment: Environment, id: string): Promise<Response> {
  const { metadata, value } = await environment.SUGESTOES.getWithMetadata(
    `${KeyPrefix.ATTACHMENT}${id}`,
    'stream',
  );
  if (value == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.fileNotFound);
  }
  const name =
    cleanText(valueAt(metadata, wireFields.name), FILE_NAME_LENGTH) || copy.text.defaultFileName;
  return new Response(value, {
    headers: {
      'cache-control': 'no-store',
      'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
      'content-type':
        cleanText(valueAt(metadata, wireFields.kind), FILE_KIND_LENGTH) ||
        'application/octet-stream',
      'x-content-type-options': 'nosniff',
    },
  });
}
