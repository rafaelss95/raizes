import type { Family, FamilyDocument } from '#source/client/family/family-types';
import { driveCopyTexts } from '#source/drive-copy/drive-copy-texts';

const FORBIDDEN_CHARACTERS_PATTERN = /["*/<>?\\|]/gu;
const PART_PATTERN = /, imagem \d+(?:, parte [a-z])?$/u;
const REPEATED_SPACE_PATTERN = /\s+/gu;

export function driveDocuments(family: Family): ReadonlyArray<DriveDocument> {
  const groups = new Map<string, [FamilyDocument, ...FamilyDocument[]]>();
  for (const document of family.documents) {
    const key = `${document.year} ${wholeTitle(document)}`;
    const group = groups.get(key);
    if (group == null) {
      groups.set(key, [document]);
    } else {
      group.push(document);
    }
  }
  const usedNames = new Set<string>();
  return [...groups.values()]
    .map((group) => driveDocument(group, usedNames))
    .toSorted((one, other) => one.fileName.localeCompare(other.fileName, 'pt-BR'));
}

function driveDocument(
  group: readonly [FamilyDocument, ...FamilyDocument[]],
  usedNames: Set<string>,
): DriveDocument {
  const [first] = group;
  const isClue = group.some((document) => document.isClue === true);
  const title = wholeTitle(first);
  return {
    address: first.address,
    fileName: freeName(fileTitle(first.year, title, isClue), usedNames),
    id: first.id,
    isClue,
    location: [...new Set(group.map((document) => document.location))].join('; '),
    pictures: group.flatMap((document) => document.sheets.map((sheet) => sheet.file)),
    title,
    year: first.year,
  };
}

function fileTitle(year: string, title: string, isClue: boolean): string {
  return [year, isClue ? driveCopyTexts.clueInName : '', title]
    .join(' ')
    .replaceAll(':', ',')
    .replaceAll(FORBIDDEN_CHARACTERS_PATTERN, ' ')
    .replaceAll(REPEATED_SPACE_PATTERN, ' ')
    .trim();
}

function freeName(title: string, usedNames: Set<string>): string {
  let name = `${title}.pdf`;
  for (let copyNumber = 2; usedNames.has(name); copyNumber += 1) {
    name = `${title} (${copyNumber}).pdf`;
  }
  usedNames.add(name);
  return name;
}

function wholeTitle(document: FamilyDocument): string {
  return document.title.replace(PART_PATTERN, '');
}

export type DriveDocument = {
  address: string;
  fileName: string;
  id: string;
  isClue: boolean;
  location: string;
  pictures: ReadonlyArray<string>;
  title: string;
  year: string;
};
