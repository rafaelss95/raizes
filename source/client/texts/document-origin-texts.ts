import type { FamilyDocument } from '#source/client/family/family-types';
import { originLines } from '#source/client/family/document-origin';

export const ORIGINS_FILE_NAME = 'Origem dos documentos.txt';

export function citationText(familyDocument: FamilyDocument): string {
  return `${familyDocument.title}: ${originLines(familyDocument).join('. ')}`;
}

export function originsFileText(documents: ReadonlyArray<FamilyDocument>): string {
  return documents
    .map((each) => [`${each.title} (${each.year})`, ...originLines(each)].join('\n'))
    .join('\n\n');
}
