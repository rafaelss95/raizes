import type { JsonRecord } from '#source/infrastructure/json-values';
import { isImageKind } from '#source/client/forms/attachment-rules';
import { smallerPhoto } from '#source/client/forms/photo';
import { valueAt } from '#source/infrastructure/json-values';
import { ATTACHMENTS_PATH, FILE_NAME_HEADER, wireFields } from '#source/infrastructure/wire-format';

export async function uploadFile(file: File): Promise<FileUpload> {
  const content = isImageKind(file.type) ? await smallerPhoto(file) : file;
  const response = await fetch(ATTACHMENTS_PATH, {
    body: content,
    headers: { [FILE_NAME_HEADER]: encodeURIComponent(file.name), 'content-type': content.type },
    method: 'POST',
  });
  if (!response.ok) {
    return { refusal: response, sentFile: null };
  }
  return {
    refusal: null,
    sentFile: {
      [wireFields.id]: valueAt(await response.json(), wireFields.id),
      [wireFields.kind]: content.type,
      [wireFields.name]: file.name,
      [wireFields.size]: content.size,
    },
  };
}

type FileUpload = { refusal: Response | null; sentFile: JsonRecord | null };
