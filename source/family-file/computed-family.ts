import { instantFrom } from '@rafaelss95/toolkit/parsed-date';
import type {
  Branch,
  Family,
  FamilyDocument,
  Hypothesis,
  Person,
  Place,
} from '#source/client/family/family-types';
import type {
  StoredDocument,
  StoredFamily,
  StoredHypothesis,
  StoredPerson,
  StoredPlace,
} from '#source/family-file/stored-family';
import { familyOrNull } from '#source/client/family/family-file';
import { familyFileTexts, fromText, inText } from '#source/client/texts/family-file-texts';
import { citationsByPerson } from '#source/family-file/citations';
import { ancestorIds, childrenByParent, generationsFrom } from '#source/family-file/family-links';
import { levelUpdates } from '#source/family-file/level-updates';
import { withOwnedSources } from '#source/family-file/owned-sources';
import { recordedDiscoveries } from '#source/family-file/recorded-discoveries';
import { withRecordedFacts } from '#source/family-file/recorded-facts';
import { citedPeople } from '#source/family-file/recorded-people';
import { storedFamilyOrNull } from '#source/family-file/stored-family';
import { birthCard, deathCard } from '#source/family-file/written-cards';
import { withWrittenPlaces } from '#source/family-file/written-places';

const PICTURE_PATTERN = /(?=\.webp$)/u;
const THUMBNAIL_MARK = '-thumb';
const dayFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Bahia',
});

export function computedFamily(stored: StoredFamily): Family {
  const { knownLevels: _knownLevels, ...shown } = stored;
  const { branches, documents, hypotheses, people, places, startPersonId } = shown;
  const ids = new Set(people.map(({ id }) => id));
  const levelChanges = (shown.levelChanges ?? []).filter(
    ({ childId, parentId }) => ids.has(childId) && ids.has(parentId),
  );
  const knownPeople = recordedPeople(stored);
  const shownPeople = computedPeople(knownPeople, startPersonId);
  const updates = [levelUpdates(levelChanges, shownPeople), shown.updates ?? []].flat();
  const branchNames = branches.map(({ name }) => name);
  const nameById = new Map(people.map(({ id, name }) => [id, name]));
  const startName = nameById.get(startPersonId) ?? '';
  const lastUpdate = updates
    .map(({ createdAt }) => createdAt)
    .toSorted()
    .at(-1);
  return {
    ...shown,
    branches: branches.map(({ basePeople, id, name, side }) => ({
      basePeople,
      explanation: familyFileTexts.branchExplanation(
        basePeople.map((personId) => firstWord(nameById.get(personId) ?? '')),
      ),
      id,
      name,
      side,
    })),
    brandLabel: familyFileTexts.brandLabel(branchNames),
    description: familyFileTexts.description(branchNames),
    discoveries: [
      recordedDiscoveries({ ...stored, people: knownPeople }),
      stored.discoveries ?? [],
    ].flat(),
    documents: documents.map((document) => computedDocument(document)),
    hypotheses: computedHypotheses(hypotheses, stored),
    levelChanges,
    people: shownPeople,
    places: Object.fromEntries(
      Object.entries(places).map(([id, place]) => [id, computedPlace(place)]),
    ),
    reviewerName: firstWord(startName),
    updateText:
      lastUpdate == null
        ? ''
        : familyFileTexts.updated(dayFormat.format(instantFrom(lastUpdate)), startName),
    updates,
  };
}

export function familyFromFile(text: string): Family | null {
  const stored = storedFamilyOrNull(text);
  return stored == null ? null : familyOrNull(JSON.stringify(computedFamily(stored)));
}

export function thumbnailOf({ sheets }: StoredDocument): string {
  return (sheets.at(0)?.file ?? '').replace(PICTURE_PATTERN, THUMBNAIL_MARK);
}

function branchTextOf(
  { branch = '', personIds = [] }: StoredHypothesis,
  { branches }: StoredFamily,
  sides: ReadonlyMap<Branch['side'], ReadonlySet<string>>,
): string {
  const side = [...sides].find(([, ids]) => personIds.some((id) => ids.has(id)))?.at(0);
  const names = branches.flatMap((each) => (each.side === side ? [each.name] : []));
  return names.length === 0 ? branch : familyFileTexts.branch(names);
}

function computedDocument(document: StoredDocument): FamilyDocument {
  return {
    ...document,
    people: citedPeople(document),
    thumbnail: document.thumbnail ?? thumbnailOf(document),
  };
}

function computedHypotheses(
  hypotheses: ReadonlyArray<StoredHypothesis>,
  stored: StoredFamily,
): ReadonlyArray<Hypothesis> {
  const sides = peopleBySide(stored);
  return hypotheses.map((hypothesis) => ({
    ...hypothesis,
    badge: hypothesis.isClue ? familyFileTexts.clue : familyFileTexts.toCheck,
    branch: branchTextOf(hypothesis, stored, sides),
  }));
}

function computedPeople(
  people: ReadonlyArray<StoredPerson>,
  startPersonId: string,
): ReadonlyArray<Person> {
  const ancestors = ancestorIds(people, startPersonId);
  const children = childrenByParent(people);
  const generations = generationsFrom(people, startPersonId);
  return people.map(({ matchClues: _clues, parentSources: _sources, ...person }) => {
    const shortDeath = deathCard(person);
    return {
      ...person,
      children: children.get(person.id) ?? [],
      generation: generations.get(person.id) ?? 0,
      shortBirth: birthCard(person),
      ...(!ancestors.has(person.id) && { isCollateral: true }),
      ...(shortDeath.length > 0 && { shortDeath }),
    };
  });
}

function computedPlace(place: StoredPlace): Place {
  return {
    ...place,
    fromText: place.fromText ?? fromText(place.name),
    inText: place.inText ?? inText(place.name),
  };
}

function firstWord(text: string): string {
  const [word = ''] = text.split(' ');
  return word;
}

function peopleBySide({
  branches,
  people,
}: StoredFamily): ReadonlyMap<Branch['side'], ReadonlySet<string>> {
  const children = childrenByParent(people);
  const reach = new Map<Branch['side'], Set<string>>();
  for (const { basePeople, side } of branches) {
    const known = reach.get(side) ?? new Set();
    const ancestors = basePeople.flatMap((id) => [...ancestorIds(people, id)]);
    const reached = new Set(ancestors.filter((id) => !basePeople.includes(id)));
    for (const id of reached) {
      for (const childId of children.get(id) ?? []) {
        reached.add(childId);
      }
    }
    for (const id of [basePeople, [...reached]].flat()) {
      known.add(id);
    }
    reach.set(side, known);
  }
  return reach;
}

function recordedPeople({ documents, people, places }: StoredFamily): ReadonlyArray<StoredPerson> {
  const citations = citationsByPerson(documents);
  const owned = new Map<string, StoredDocument[]>();
  for (const document of documents) {
    for (const ownerId of document.ownerIds) {
      const known = owned.get(ownerId) ?? [];
      known.push(document);
      owned.set(ownerId, known);
    }
  }
  return people.map((person) => {
    const recorded = withRecordedFacts(person, {
      citations: citations.get(person.id) ?? [],
      places,
    });
    return withWrittenPlaces(withOwnedSources(recorded, owned.get(person.id) ?? []), places);
  });
}
