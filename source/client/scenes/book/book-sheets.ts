import type { FamilyDocument } from '#source/client/family/family-types';
import type { TextStyle } from '#source/client/scenes/book/book-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { originLines } from '#source/client/family/document-origin';
import {
  bookColors,
  CONTENT_WIDTH_IN_POINTS,
  pageSize,
  textStyles,
} from '#source/client/scenes/book/book-types';
import { bookTexts } from '#source/client/texts/book-texts';

const area = { width: pageSize.width - 48, x: 24, y: 24 };
const captionPlace = { gap: 14, lowestTop: 558 };
const addressStyle = { ...textStyles.origin, color: bookColors.rule };
const locationStyle = { ...textStyles.caption, color: bookColors.rule };
const titleStyle = { ...textStyles.section, color: bookColors.cream };

export async function writeSheet(
  writer: BookWriter,
  file: string,
  familyDocument: FamilyDocument,
): Promise<boolean> {
  const captionTexts = captionOf(familyDocument);
  const top = captionTop(writer, captionTexts);
  const height = top - captionPlace.gap - area.y;
  writer.startPage(bookColors.soot, bookColors.cream);
  const isShown = await writer.photo(file, { ...area, height }, () => {
    writer.moveTo(height / 2);
    writer.write(bookTexts.missingSheet, { ...textStyles.body, color: bookColors.cream });
  });
  writer.moveTo(top);
  for (const { style, text } of captionTexts) {
    writer.write(text, style);
  }
  return isShown;
}

function captionOf(familyDocument: FamilyDocument): ReadonlyArray<CaptionText> {
  const [location = '', address] = originLines(familyDocument);
  return [
    { style: titleStyle, text: familyDocument.title },
    { style: locationStyle, text: location },
    address == null ? [] : { style: addressStyle, text: address },
  ].flat();
}

function captionTop(writer: BookWriter, captionTexts: ReadonlyArray<CaptionText>): number {
  let height = 0;
  for (const { style, text } of captionTexts) {
    height += writer.wrapped(text, style, CONTENT_WIDTH_IN_POINTS).length * style.lineHeight;
  }
  return Math.min(captionPlace.lowestTop, pageSize.height - pageSize.bottom - height);
}

type CaptionText = { style: TextStyle; text: string };
