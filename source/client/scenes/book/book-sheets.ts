import type { FamilyDocument } from '#source/client/family/family-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { jpegOf, loadedSource } from '#source/client/scenes/book/book-pictures';
import { bookColors, pageSize, textStyles } from '#source/client/scenes/book/book-types';
import { bookTexts } from '#source/client/texts/book-texts';

const area = { height: 520, width: pageSize.width - 48, x: 24, y: 24 };
const LONGEST_IMAGE_SIDE_IN_PIXELS = 1500;
const TITLE_TOP = 558;

export async function writeSheet(
  writer: BookWriter,
  file: string,
  { location, title }: FamilyDocument,
): Promise<boolean> {
  const source = await loadedSource(file);
  const bytes = source == null ? null : await pictureOrNull(source);
  writer.startPage(bookColors.soot, bookColors.cream);
  if (bytes == null) {
    writer.moveTo(area.height / 2);
    writer.write(bookTexts.missingSheet, { ...textStyles.body, color: bookColors.cream });
  } else {
    await writer.image(bytes, area);
  }
  writer.moveTo(TITLE_TOP);
  writer.write(title, { ...textStyles.section, color: bookColors.cream });
  writer.write(location, { ...textStyles.caption, color: bookColors.rule });
  return bytes != null;
}

async function pictureOrNull(source: HTMLImageElement): Promise<ArrayBuffer | null> {
  try {
    return await sheetPicture(source);
  } catch {
    return null;
  }
}

function sheetPicture(source: HTMLImageElement): Promise<ArrayBuffer> {
  const { naturalHeight, naturalWidth } = source;
  const scale = Math.min(1, LONGEST_IMAGE_SIDE_IN_PIXELS / Math.max(naturalHeight, naturalWidth));
  const size = { height: naturalHeight * scale, width: naturalWidth * scale };
  return jpegOf(size, (context, canvas) => {
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
  });
}
