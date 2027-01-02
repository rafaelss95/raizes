export const BYTES_IN_A_MEGABYTE = 1_048_576;
export const MAXIMUM_ATTACHMENT_COUNT = 5;
export const MAXIMUM_ATTACHMENT_MEGABYTE_COUNT = 10;
const attachmentKinds: ReadonlySet<string> = new Set([
  'application/pdf',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export function isAttachmentKind(kind: string): boolean {
  return attachmentKinds.has(kind);
}
