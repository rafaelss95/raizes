import type { JsonRecord } from '#source/infrastructure/json-values';
import { fileRefusal, fileSizeText, isImageKind } from '#source/client/forms/attachment-rules';
import { showFormError, showFormStatus } from '#source/client/forms/form-status';
import { smallerPhoto } from '#source/client/forms/photo';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { elementOf, escapedHtml, isMotionReduced } from '#source/client/page/dom';
import { attachmentCopy } from '#source/client/texts/forms-texts';
import { valueAt } from '#source/infrastructure/json-values';
import { ATTACHMENTS_PATH, FILE_NAME_HEADER, wireFields } from '#source/infrastructure/wire-format';

const FORM = 'suggestion';
const REMOVE_ICON =
  '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9.500 7V4h5v3M6.500 7l.9 13h9.200l.9-13M10 11v5M14 11v5"/></svg>';
const attached: AttachedFiles = { addedCount: 0, files: [] };

export function attachedFileIds(): ReadonlyArray<number> {
  return attached.files.map(({ id }) => id);
}

export function attachmentCount(): number {
  return attached.files.length;
}

export function clearAttachments(): void {
  for (const { photoAddress, row } of attached.files) {
    releasePhoto(photoAddress);
    row.remove();
  }
  attached.files = [];
}

export function clearSentAttachments(): void {
  const { files } = attached;
  attached.files = files.filter(({ sentFile }) => sentFile != null);
  clearAttachments();
  attached.files = files.filter(({ sentFile }) => sentFile == null);
}

export function startAttachments(): void {
  const field = elementOf('suggestion-files', HTMLInputElement);
  elementOf('suggestion-attach', HTMLElement).addEventListener('click', () => {
    field.click();
  });
  field.addEventListener('change', () => {
    addFiles([...(field.files ?? [])]);
    field.value = '';
  });
}

export async function uploadAttachments(): Promise<AttachmentUpload> {
  const { files } = attached;
  for (const attachment of files) {
    if (attachment.sentFile != null || attachment.isRemoved) {
      continue;
    }
    const { file } = attachment;
    const content = isImageKind(file.type) ? await smallerPhoto(file) : file;
    const response = await fetch(ATTACHMENTS_PATH, {
      body: content,
      headers: { [FILE_NAME_HEADER]: encodeURIComponent(file.name), 'content-type': content.type },
      method: 'POST',
    });
    if (!response.ok) {
      return { files: [], refusal: response };
    }
    attachment.sentFile = {
      [wireFields.id]: valueAt(await response.json(), wireFields.id),
      [wireFields.kind]: content.type,
      [wireFields.name]: file.name,
      [wireFields.size]: content.size,
    };
  }
  const kept = files.filter(({ isRemoved }) => !isRemoved);
  return { files: kept.map(({ sentFile }) => sentFile), refusal: null };
}

function addFile(file: File): void {
  const row = attachmentRow(file);
  const photoAddress = isImageKind(file.type) ? URL.createObjectURL(file) : null;
  attached.addedCount += 1;
  const attachment: Attachment = {
    file,
    id: attached.addedCount,
    isRemoved: false,
    photoAddress,
    row,
    sentFile: null,
  };
  if (photoAddress != null) {
    showPhoto(row, photoAddress);
  }
  row.querySelector('button')?.addEventListener('click', () => {
    removeAttachment(attachment);
  });
  attached.files = [...attached.files, attachment];
  elementOf('suggestion-attachments', HTMLElement).append(row);
  if (!isMotionReduced()) {
    row.animate(
      [
        { opacity: 0, transform: 'translateY(-8px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 260, easing: SMOOTH_EASING },
    );
  }
}

function addFiles(files: ReadonlyArray<File>): void {
  const refusals: string[] = [];
  for (const file of files) {
    if (isAttached(file)) {
      continue;
    }
    const refusal = fileRefusal(file, attached.files.length);
    if (refusal == null) {
      addFile(file);
    } else {
      refusals.push(refusal);
    }
  }
  if (refusals.length === 0) {
    showFormStatus(FORM, null);
  } else {
    showFormError(FORM, refusals.join(' '));
  }
}

function attachmentRow({ name, size, type }: File): HTMLElement {
  const isImage = isImageKind(type);
  const kind = isImage ? attachmentCopy.photo : attachmentCopy.document;
  const row = document.createElement('li');
  row.innerHTML = `<span class="thumbnail">${isImage ? '' : attachmentCopy.document}</span><span class="attachment-name">${escapedHtml(name)}<small>${kind}, ${fileSizeText(size)}</small></span><button class="button button-icon" type="button" aria-label="${attachmentCopy.remove}" data-label="${attachmentCopy.remove}">${REMOVE_ICON}</button>`;
  return row;
}

async function foldRow(row: HTMLElement): Promise<void> {
  const animation = row.animate(
    [
      { height: `${String(row.offsetHeight)}px`, opacity: 1 },
      { height: '0px', opacity: 0 },
    ],
    { duration: 200, easing: 'ease-in', fill: 'forwards' },
  );
  try {
    await animation.finished;
  } finally {
    row.remove();
  }
}

function isAttached({ name, size }: File): boolean {
  return attached.files.some(({ file }) => file.name === name && file.size === size);
}

function releasePhoto(photoAddress: string | null): void {
  if (photoAddress != null) {
    URL.revokeObjectURL(photoAddress);
  }
}

function removeAttachment(attachment: Attachment): void {
  Object.assign(attachment, { isRemoved: true });
  attached.files = attached.files.filter((other) => other !== attachment);
  releasePhoto(attachment.photoAddress);
  if (isMotionReduced()) {
    attachment.row.remove();
  } else {
    foldRow(attachment.row).catch(() => null);
  }
  showFormStatus(FORM, null);
}

function showPhoto(row: HTMLElement, photoAddress: string): void {
  const photo = new Image();
  photo.alt = '';
  photo.addEventListener('load', () => {
    row.querySelector('.thumbnail')?.replaceChildren(photo);
  });
  photo.src = photoAddress;
}

type AttachedFiles = { addedCount: number; files: ReadonlyArray<Attachment> };

type Attachment = {
  file: File;
  id: number;
  isRemoved: boolean;
  photoAddress: string | null;
  row: HTMLElement;
  sentFile: JsonRecord | null;
};

type AttachmentUpload = { files: ReadonlyArray<JsonRecord | null>; refusal: Response | null };
