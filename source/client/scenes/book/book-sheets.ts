import type { FamilyDocument } from '#source/client/family/family-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { originLines } from '#source/client/family/document-origin';
import { bookColors, pageSize, textStyles } from '#source/client/scenes/book/book-types';
import { bookTexts } from '#source/client/texts/book-texts';

const area = { height: 520, width: pageSize.width - 48, x: 24, y: 24 };
const TITLE_TOP = 558;

export async function writeSheet(
  writer: BookWriter,
  file: string,
  familyDocument: FamilyDocument,
): Promise<boolean> {
  writer.startPage(bookColors.soot, bookColors.cream);
  const isShown = await writer.photo(file, area, () => {
    writer.moveTo(area.height / 2);
    writer.write(bookTexts.missingSheet, { ...textStyles.body, color: bookColors.cream });
  });
  writer.moveTo(TITLE_TOP);
  writer.write(familyDocument.title, { ...textStyles.section, color: bookColors.cream });
  const [location = '', address] = originLines(familyDocument);
  writer.write(location, { ...textStyles.caption, color: bookColors.rule });
  if (address != null) {
    writer.write(address, { ...textStyles.origin, color: bookColors.rule });
  }
  return isShown;
}
