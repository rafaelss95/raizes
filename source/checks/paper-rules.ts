import type { Family } from '#source/client/family/family-types';
import type { StoredDocument, StoredFamily } from '#source/family-file/stored-family';
import { isKnownKind } from '#source/client/texts/archive-texts';
import { thumbnailOf } from '#source/family-file/computed-family';
import { citedPeople } from '#source/family-file/recorded-people';
import { storedFamilyOrNull } from '#source/family-file/stored-family';

export function paperProblems(text: string, paths: ReadonlyArray<string>): ReadonlyArray<string> {
  const stored = storedFamilyOrNull(text);
  return stored == null
    ? []
    : [documentProblems(stored, new Set(paths)), linkProblems(stored)].flat();
}

export function sourcePageProblems({ people, sourcePages = [] }: Family): ReadonlyArray<string> {
  const named = new Set(
    people.flatMap(({ mentions = [], sources = [] }) =>
      [sources, mentions.map(({ title }) => title)].flat(),
    ),
  );
  const texts = sourcePages.map(({ text }) => text);
  return texts.flatMap((text, index) =>
    [
      named.has(text)
        ? []
        : `Source page ${String(index + 1)} of the family data is the source of nobody`,
      texts.indexOf(text) === index
        ? []
        : `Source page ${String(index + 1)} of the family data repeats another one`,
    ].flat(),
  );
}

function documentProblems(
  { documents }: StoredFamily,
  paths: ReadonlySet<string>,
): ReadonlyArray<string> {
  return documents.flatMap((document, index) => {
    const place = `Document ${String(index + 1)} of the family data`;
    return [
      isKnownKind(document.kind)
        ? []
        : `${place} has a kind that no group of the archive has; add it to archive-texts.ts`,
      picturesOf(document).every((file) => paths.has(file)) ? [] : `${place} has no picture`,
      document.passages.length > 0 && document.record == null
        ? `${place} has a transcription without a record of what it says`
        : [],
    ].flat();
  });
}

function linkProblems({ documents, indexRecords, people }: StoredFamily): ReadonlyArray<string> {
  const papers = documents.map((document) => ({
    addresses: [document.address, document.sheetAddresses ?? []].flat(),
    personIds: new Set([document.ownerIds, citedPeople(document)].flat()),
    token: `{document:${document.id}}`,
  }));
  const indexed = new Set(indexRecords.map(({ address }) => address));
  const papersByAddress = new Map<string, Paper[]>();
  for (const paper of papers) {
    for (const address of paper.addresses) {
      const known = papersByAddress.get(address) ?? [];
      known.push(paper);
      papersByAddress.set(address, known);
    }
  }
  return people.flatMap(({ id, links, sources = [] }, index) => {
    const told = new Set(sources);
    const isRepeated = links.some(
      ({ address }) =>
        indexed.has(address) ||
        (papersByAddress.get(address) ?? []).some(
          ({ personIds, token }) => personIds.has(id) || told.has(token),
        ),
    );
    return isRepeated
      ? [`Person ${String(index + 1)} of the family data has a link that repeats a document`]
      : [];
  });
}

function picturesOf(document: StoredDocument): ReadonlyArray<string> {
  const { sheets, thumbnail = thumbnailOf(document) } = document;
  return [thumbnail, ...sheets.map(({ file }) => file)];
}

type Paper = { addresses: ReadonlyArray<string>; personIds: ReadonlySet<string>; token: string };
