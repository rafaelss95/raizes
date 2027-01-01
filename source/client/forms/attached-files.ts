import type { JsonRecord } from '#source/infrastructure/json-values';

export const attached: AttachedFiles = { addedCount: 0, files: [] };

export function attachedFileIds(): ReadonlyArray<number> {
  return attached.files.map(({ id }) => id);
}

type AttachedFiles = { addedCount: number; files: ReadonlyArray<Attachment> };

export type Attachment = {
  file: File;
  id: number;
  isRemoved: boolean;
  photoAddress: string | null;
  row: HTMLElement;
  sentFile: JsonRecord | null;
};
