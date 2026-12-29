import {
  kilobytesText,
  megabytesText,
  tooLargeFileText,
  tooManyFilesText,
  wrongFileKindText,
} from '#source/client/texts/forms-texts';

const BYTES_IN_A_KILOBYTE = 1024;
const BYTES_IN_A_MEGABYTE = 1_048_576;
const DOCUMENT_KIND = 'application/pdf';
const IMAGE_KIND_PREFIX = 'image/';
const MAXIMUM_FILE_COUNT = 5;
const MAXIMUM_MEGABYTE_COUNT = 10;

export function fileRefusal(file: FileFacts, attachedFileCount: number): string | null {
  if (!isImageKind(file.type) && file.type !== DOCUMENT_KIND) {
    return wrongFileKindText(file.name);
  }
  if (file.size > MAXIMUM_MEGABYTE_COUNT * BYTES_IN_A_MEGABYTE) {
    return tooLargeFileText(file.name, MAXIMUM_MEGABYTE_COUNT);
  }
  return attachedFileCount === MAXIMUM_FILE_COUNT
    ? tooManyFilesText(file.name, MAXIMUM_FILE_COUNT)
    : null;
}

export function fileSizeText(byteCount: number): string {
  return byteCount < BYTES_IN_A_MEGABYTE
    ? kilobytesText(Math.max(1, Math.round(byteCount / BYTES_IN_A_KILOBYTE)))
    : megabytesText(byteCount / BYTES_IN_A_MEGABYTE);
}

export function isImageKind(kind: string): boolean {
  return kind.startsWith(IMAGE_KIND_PREFIX);
}

export type FileFacts = { name: string; size: number; type: string };
