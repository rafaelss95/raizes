import type { FamilyDocument } from '#source/client/family/family-types';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import { originLines } from '#source/client/family/document-origin';
import { originalText, plainLine } from '#source/client/scenes/book/book-content';
import { writeSheet } from '#source/client/scenes/book/book-sheets';
import { textStyles } from '#source/client/scenes/book/book-types';
import { writeText } from '#source/client/scenes/book/person-pages';
import { bookTexts } from '#source/client/texts/book-texts';
import { citationText } from '#source/client/texts/document-origin-texts';

export async function writeDocument(
  writer: BookWriter,
  familyDocument: FamilyDocument,
): Promise<ReadonlyArray<string>> {
  const { isClue, modernText, ownerIds, people, sheets, title } = familyDocument;
  const missingSheets: string[] = [];
  const mentionPeople = (): void => {
    for (const id of new Set([ownerIds.slice(0, 1), people].flat())) {
      writer.mention(id);
    }
  };
  for (const { file } of sheets) {
    const isShown = await writeSheet(writer, file, familyDocument);
    if (!isShown) {
      missingSheets.push(file);
    }
    mentionPeople();
  }
  writer.cite(citationText(familyDocument));
  writer.startPage();
  if (sheets.length === 0) {
    mentionPeople();
  }
  writer.write(title, { ...textStyles.heading, lineHeight: 26, size: 20 });
  if (sheets.length === 0) {
    for (const line of originLines(familyDocument)) {
      writer.write(line, textStyles.caption);
    }
  }
  if (isClue === true) {
    writer.write(bookTexts.clue, textStyles.caption);
  }
  writeText(writer, bookTexts.documentOriginal, [plainLine(originalText(familyDocument))]);
  writeText(writer, bookTexts.documentSummary, [plainLine(modernText)]);
  return missingSheets;
}
