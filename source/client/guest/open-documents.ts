import type { Family, FamilyDocument } from '#source/client/family/family-types';
import type { TextCheck } from '#source/client/guest/private-texts';
import { livingPeople, privateTextCheck } from '#source/client/guest/private-texts';

const FILE_PATTERN = /\/(?<id>doc-\d+)(?:-thumb)?\.webp$/u;
const FIRST_RECENT_YEAR = 1927;
const YEAR_PATTERN = /(?<![\d.])(?:1\d|20)\d{2}(?!\d)/gu;
const reviewedFiles: ReadonlySet<string> = new Set(['doc-872', 'doc-873', 'doc-874', 'doc-875']);

export function openDocumentIds(family: Family): ReadonlySet<string> {
  const { documents, people } = family;
  const livingIds = new Set(livingPeople(people).map(({ id }) => id));
  const isPrivate = privateTextCheck(family);
  const closedFiles = new Set<string>();
  const openableDocuments = documents.filter((document) => {
    const isOpen =
      isBuilt(document) && isOld(document) && !namesLiving(document, livingIds, isPrivate);
    for (const file of isOpen ? [] : filesOf(document)) {
      closedFiles.add(file);
    }
    return isOpen;
  });
  return new Set(
    openableDocuments.flatMap((document) =>
      filesOf(document).some((file) => closedFiles.has(file)) ? [] : [document.id],
    ),
  );
}

function filesOf({ sheets, thumbnail }: FamilyDocument): ReadonlyArray<string> {
  return [thumbnail, ...sheets.map(({ file }) => file)].map(
    (file) => FILE_PATTERN.exec(`/${file}`)?.groups?.id ?? file,
  );
}

function isBuilt({ sheets, thumbnail }: FamilyDocument): boolean {
  return [thumbnail, ...sheets.map(({ file }) => file)].every((file) =>
    FILE_PATTERN.test(`/${file}`),
  );
}

function isOld(document: FamilyDocument): boolean {
  const { location, year } = document;
  const files = filesOf(document);
  const years = yearsIn(year);
  return (
    files.every((file) => reviewedFiles.has(file)) ||
    (years.length > 0 &&
      [years, yearsIn(location), yearsIn(writtenText(document))]
        .flat()
        .every((each) => each < FIRST_RECENT_YEAR))
  );
}

function namesLiving(
  document: FamilyDocument,
  livingIds: ReadonlySet<string>,
  isPrivate: TextCheck,
): boolean {
  const { kind, location, modernText, ownerIds, passages, people, title, todayText } = document;
  const namedIds = passages.flatMap(({ lines }) =>
    lines.flatMap(({ names = [] }) => names.map((name) => name.personId)),
  );
  const texts = [
    [kind, location, modernText, title],
    (todayText?.sentences ?? []).map(({ text }) => text),
    (todayText?.terms ?? []).map(({ meaning }) => meaning),
    passages.flatMap(({ lines }) => lines.map(({ text }) => text)),
  ].flat();
  return (
    [ownerIds, people, namedIds].flat().some((id) => livingIds.has(id)) ||
    texts.some((text) => isPrivate(text))
  );
}

function writtenText({ passages }: FamilyDocument): string {
  return passages.flatMap(({ lines }) => lines.map(({ text }) => text)).join('\n');
}

function yearsIn(text: string): ReadonlyArray<number> {
  return (text.match(YEAR_PATTERN) ?? []).map(Number);
}
