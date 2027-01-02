import type { Family, FamilyDocument } from '#source/client/family/family-types';
import { documentFileOf } from '#source/infrastructure/document-file';

const PICTURE_PATTERN = /^documents\/doc-\d+-(?:ink|strip)-\d+\.webp$/u;

export function handwritingProblems(
  paths: ReadonlyArray<string>,
  { documents, people }: Family,
): ReadonlyArray<string> {
  const known = new Set(paths);
  const byId = new Map(documents.map((document) => [document.id, document]));
  return people.flatMap(({ handwriting, id, isDeceased }, index) => {
    if (handwriting == null) {
      return [];
    }
    const { documentId, inks, strip } = handwriting;
    const document = byId.get(documentId);
    const place = `The handwriting of person ${String(index + 1)} of the family data`;
    if (document == null) {
      return [`${place} is of an unknown document`];
    }
    const files = filesOf(document);
    const pictures = [inks, strip].flat();
    return [
      inks.length > 0 && pictures.every((file) => PICTURE_PATTERN.test(file) && known.has(file))
        ? []
        : `${place} has no picture`,
      pictures.every((file) => files.has(documentFileOf(`/${file}`)))
        ? []
        : `${place} has a picture of another document`,
      isDeceased === true ? [] : `${place} is of a living person`,
      namesPerson(document, id) ? [] : `${place} is of a document that does not name the person`,
    ].flat();
  });
}

function filesOf({ sheets }: FamilyDocument): ReadonlySet<string | null> {
  return new Set(sheets.map(({ file }) => documentFileOf(`/${file}`)));
}

function namesPerson({ passages }: FamilyDocument, id: string): boolean {
  return passages.some(({ lines }) =>
    lines.some(({ names = [] }) => names.some(({ personId }) => personId === id)),
  );
}
