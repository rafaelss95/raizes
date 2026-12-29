import type { DocumentSheet } from '#source/client/family/family-types';

const pictures = new Map<string, HTMLImageElement>();

export async function loadedPictures(
  sheets: ReadonlyArray<DocumentSheet>,
): Promise<ReadonlyArray<HTMLImageElement> | null> {
  try {
    return await Promise.all(sheets.map(({ file }) => loadedPicture(file)));
  } catch {
    return null;
  }
}

async function loadedPicture(file: string): Promise<HTMLImageElement> {
  const picture = pictures.get(file) ?? new Image();
  if (!pictures.has(file)) {
    picture.src = file;
  }
  await picture.decode();
  pictures.set(file, picture);
  return picture;
}
