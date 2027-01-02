import type { PreparationStep } from '#source/client/app/preparation-step';
import type { FamilyDocument, Person } from '#source/client/family/family-types';
import type { GlossaryEntry } from '#source/client/glossary/glossary-entries';
import { isLockedDocument } from '#source/client/family/document-access';
import { rememberedByPerson } from '#source/client/family/family-memory';
import { family, personOf } from '#source/client/family/family-store';
import { normalizedText } from '#source/client/family/names';
import { glossaryEntries } from '#source/client/glossary/glossary-entries';
import { glossaryMatches } from '#source/client/glossary/glossary-matches';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { FoundPart, writtenTexts } from '#source/client/search/document-hit';

const matchesOfPerson = rememberedByPerson((id) => glossaryMatches(personText(personOf(id))));
const matchesOfTexts = new WeakMap<FamilyDocument, ReadonlyArray<MatchedText>>();
const SHOWN_SPELLINGS = 4;
const TEXT_SEPARATOR = '\n';

export function glossaryUses(): ReadonlyArray<GlossaryUse> {
  const uses = new Map(glossaryEntries.map((entry) => [entry.id, emptyUse(entry)]));
  for (const document of openDocuments()) {
    addDocument(uses, document);
  }
  for (const person of family().people) {
    const matches = matchesOfPerson(person.id);
    for (const id of new Set(matches.map(({ entry }) => entry.id))) {
      uses.get(id)?.people.push(person);
    }
  }
  return [...uses.values()].flatMap((use) =>
    use.documents.size + use.people.length === 0 ? [] : [finishedUse(use)],
  );
}

export function glossarySteps(): ReadonlyArray<PreparationStep> {
  const ofDocuments = openDocuments().map((document) => (): void => {
    matchedTexts(document);
  });
  const ofPeople = family().people.map(({ id }) => (): void => {
    matchesOfPerson(id);
  });
  return [ofDocuments, ofPeople].flat();
}

function addDocument(uses: ReadonlyMap<string, GrowingUse>, document: FamilyDocument): void {
  for (const { entry, part, written } of matchedTexts(document)) {
    const use = uses.get(entry.id);
    if (use != null) {
      addWritten(use, document, { part, written });
    }
  }
}

function addWritten(
  { documents, oldSpellings, todaySpellings }: GrowingUse,
  document: FamilyDocument,
  { part, written }: WrittenWord,
): void {
  switch (part) {
    case FoundPart.SUMMARY:
    case FoundPart.TITLE:
    case FoundPart.TODAY:
      todaySpellings.add(normalizedText(written));
      break;
    case FoundPart.TRANSCRIPTION: {
      const spelling = written.toLowerCase();
      oldSpellings.set(spelling, (oldSpellings.get(spelling) ?? 0) + 1);
      break;
    }
  }
  documents.set(document, documents.get(document) ?? written);
}

function emptyUse(entry: GlossaryEntry): GrowingUse {
  return {
    documents: new Map(),
    entry,
    oldSpellings: new Map(),
    people: [],
    todaySpellings: new Set([normalizedText(entry.word)]),
  };
}

function finishedUse(use: GrowingUse): GlossaryUse {
  const { documents, entry, oldSpellings, people, todaySpellings } = use;
  return {
    documents: [...documents]
      .map(([document, written]) => ({ document, written }))
      .toSorted((one, other) => one.document.year.localeCompare(other.document.year)),
    entry,
    people: people.toSorted((one, other) => one.name.localeCompare(other.name)),
    spellings: [...oldSpellings]
      .flatMap(([spelling, count]) =>
        todaySpellings.has(normalizedText(spelling)) ? [] : [{ count, spelling }],
      )
      .toSorted((one, other) => other.count - one.count)
      .slice(0, SHOWN_SPELLINGS)
      .map(({ spelling }) => spelling),
  };
}

function matchedTexts(document: FamilyDocument): ReadonlyArray<MatchedText> {
  const matches =
    matchesOfTexts.get(document) ??
    writtenTexts(document).flatMap(({ part, text }) =>
      glossaryMatches(text).map(({ end, entry, start }) => ({
        entry,
        part,
        written: text.slice(start, end),
      })),
    );
  matchesOfTexts.set(document, matches);
  return matches;
}

function openDocuments(): ReadonlyArray<FamilyDocument> {
  return shownDocuments().filter((document) => !isLockedDocument(document));
}

function personText(person: Person): string {
  const { baptism, birth, death, details = [], marriage, notes, registry, relationships } = person;
  const facts = [birth, baptism, marriage, death, registry];
  const told = relationships.flatMap(({ end, note, otherChildren = [] }) =>
    [end, note, otherChildren].flat(),
  );
  return [facts, notes, details.map(({ text }) => text), told]
    .flat()
    .flatMap((text) => text ?? [])
    .join(TEXT_SEPARATOR);
}

export type GlossaryUse = {
  documents: ReadonlyArray<WrittenPlace>;
  entry: GlossaryEntry;
  people: ReadonlyArray<Person>;
  spellings: ReadonlyArray<string>;
};

type GrowingUse = {
  documents: Map<FamilyDocument, string>;
  entry: GlossaryEntry;
  oldSpellings: Map<string, number>;
  people: Person[];
  todaySpellings: Set<string>;
};

type MatchedText = { entry: GlossaryEntry; part: FoundPart; written: string };

type WrittenPlace = { document: FamilyDocument; written: string };

type WrittenWord = { part: FoundPart; written: string };
