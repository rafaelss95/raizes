import type { JsonRecord } from '#source/infrastructure/json-values';
import { Store } from '#source/client/app/store';
import { fileRefusal, isImageKind } from '#source/client/forms/attachment-rules';
import { uploadFile } from '#source/client/forms/file-upload';

export const attachmentStore = new Store<ReadonlyArray<Attachment>>([]);
const added: AddedFiles = { count: 0 };
const sentFiles = new Map<number, JsonRecord | null>();

export function addFiles(files: ReadonlyArray<File>): string | null {
  const refusals = files.flatMap((file) => addFile(file) ?? []);
  return refusals.length === 0 ? null : refusals.join(' ');
}

export function clearAttachments(): void {
  forget(attachmentStore.current());
}

export function clearSentAttachments(): void {
  forget(attachmentStore.current().filter(({ id }) => sentFiles.has(id)));
}

export function removeAttachment(id: number): void {
  forget(attachmentStore.current().filter((attachment) => attachment.id === id));
}

export async function uploadAttachments(): Promise<AttachmentUpload> {
  const attachments = attachmentStore.current();
  for (const { file, id } of attachments) {
    if (sentFiles.has(id) || !isKept(id)) {
      continue;
    }
    const { refusal, sentFile } = await uploadFile(file);
    if (refusal != null) {
      return { files: [], refusal };
    }
    if (isKept(id)) {
      sentFiles.set(id, sentFile);
    }
  }
  const kept = attachments.filter(({ id }) => isKept(id));
  return { files: kept.map(({ id }) => sentFiles.get(id) ?? null), refusal: null };
}

function addFile(file: File): string | null {
  const attachments = attachmentStore.current();
  if (attachments.some((other) => isSameFile(other.file, file))) {
    return null;
  }
  const refusal = fileRefusal(file, attachments.length);
  if (refusal == null) {
    added.count += 1;
    const photoAddress = isImageKind(file.type) ? URL.createObjectURL(file) : null;
    attachmentStore.change([...attachments, { file, id: added.count, photoAddress }]);
  }
  return refusal;
}

function forget(leaving: ReadonlyArray<Attachment>): void {
  const ids = new Set(leaving.map(({ id }) => id));
  for (const { id, photoAddress } of leaving) {
    sentFiles.delete(id);
    if (photoAddress != null) {
      URL.revokeObjectURL(photoAddress);
    }
  }
  attachmentStore.change(attachmentStore.current().filter(({ id }) => !ids.has(id)));
}

function isKept(id: number): boolean {
  return attachmentStore.current().some((attachment) => attachment.id === id);
}

function isSameFile(one: File, other: File): boolean {
  return one.name === other.name && one.size === other.size;
}

type AddedFiles = { count: number };

export type Attachment = { file: File; id: number; photoAddress: string | null };

type AttachmentUpload = { files: ReadonlyArray<JsonRecord | null>; refusal: Response | null };
