import type { Family, FamilyDocument } from '#source/client/family/family-types';
import { wordOfSex } from '#source/client/family/relatives';
import { documentRoleNames, driveCopyTexts } from '#source/drive-copy/drive-copy-texts';

const FORBIDDEN_CHARACTERS_PATTERN = /["*/<>?\\|]/gu;
const PART_ID_PATTERN = /-image-\d+(?:-[a-z])?$/u;
const PART_PATTERN = /, imagem \d+(?:, parte [a-z])?$/u;
const REPEATED_SPACE_PATTERN = /\s+/gu;

export function driveDocuments(family: Family): ReadonlyArray<DriveDocument> {
  const groups = new Map<string, [FamilyDocument, ...FamilyDocument[]]>();
  for (const document of family.documents) {
    const id = wholeId(document);
    const group = groups.get(id);
    if (group == null) {
      groups.set(id, [document]);
    } else {
      group.push(document);
    }
  }
  const usedNames = new Set<string>();
  return [...groups.values()]
    .map((group) => driveDocument(family, group, usedNames))
    .toSorted((one, other) => one.fileName.localeCompare(other.fileName, 'pt-BR'));
}

function citedNames(family: Family, { record }: FamilyDocument): ReadonlyArray<string> {
  const sexes = new Map(family.people.map(({ id, sex }) => [id, sex]));
  return (record?.people ?? []).map(({ match, name, role }) => {
    const words = documentRoleNames[role];
    const sex = match == null ? undefined : sexes.get(match.personId);
    return driveCopyTexts.cited(name, typeof words === 'string' ? words : wordOfSex(sex, words));
  });
}

function driveDocument(
  family: Family,
  group: readonly [FamilyDocument, ...FamilyDocument[]],
  usedNames: Set<string>,
): DriveDocument {
  const [first] = group;
  const isClue = group.some((document) => document.isClue === true);
  const title = wholeTitle(first);
  return {
    address: first.address,
    fileName: freeName(fileTitle(first.year, title, isClue), usedNames),
    id: wholeId(first),
    isClue,
    location: [...new Set(group.map((document) => document.location))].join('; '),
    people: [...new Set(group.flatMap((document) => citedNames(family, document)))],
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

function wholeId({ id }: FamilyDocument): string {
  return id.replace(PART_ID_PATTERN, '');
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
  people: ReadonlyArray<string>;
  pictures: ReadonlyArray<string>;
  title: string;
  year: string;
};
