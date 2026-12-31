import type {
  Family,
  FamilyDocument,
  Hypothesis,
  Meeting,
  Mention,
  Origin,
  Person,
  Place,
  Relationship,
} from '#source/client/family/family-types';
import type { TextCheck } from '#source/client/guest/private-texts';
import { LifeFact, Proof, RelationshipKind } from '#source/client/family/family-types';
import { knownPlace } from '#source/client/family/known-places';
import { openDiscoveries } from '#source/client/guest/open-discoveries';
import { openDocuments } from '#source/client/guest/open-documents';
import { openSearch } from '#source/client/guest/open-search';
import { openFactSources, openGodparents, openPages } from '#source/client/guest/open-sources';
import {
  EARLIEST_PRIVATE_GENERATION,
  livingPeople,
  privateTextCheck,
  strangerCheck,
} from '#source/client/guest/private-texts';

const ANCHOR_PATTERN = /\s*<a [^>]*href="([^"]*)"[^>]*>[^<]*<\/a>/gu;
const ASIDE_PATTERN = /\s*\([^()]*\)/gu;
const FILE_PATTERN = /\/(?<id>doc-\d+)(?:-thumb)?\.webp$/u;
const RECORD_PATTERN = /ark:\/61903\/[\w:-]+/u;
const marriageFacts = new Set<LifeFact | undefined>([LifeFact.LATER_MARRIAGE, LifeFact.MARRIAGE]);
const ownFacts = new Set<LifeFact | undefined>([
  LifeFact.BAPTISM,
  LifeFact.BIRTH,
  LifeFact.BURIAL,
  LifeFact.DEATH,
]);

export function guestFamily(family: Family): Family {
  const isPrivate = privateTextCheck(family);
  const namesStranger = strangerCheck(family);
  const isPrivateStory = (text: string): boolean => isPrivate(text) || namesStranger(text);
  const living = livingOf(family);
  const documents = openDocumentsOf(family, living.livingIds, isPrivate);
  const closedAddresses = closedAddressesOf(family, documents);
  const isOpenAddress = (address: string): boolean => !closedAddresses.has(pageOf(address));
  const people = family.people.map((person) => {
    if (living.livingIds.has(person.id)) {
      return livingPerson(person);
    }
    const isStoryPrivate =
      person.generation > EARLIEST_PRIVATE_GENERATION ? isPrivate : isPrivateStory;
    const open = withOpenRecords(withOpenLinks(person, closedAddresses), documents);
    return {
      ...deceasedPerson(open, living, isPrivate, isStoryPrivate),
      ...openGodparents(person, living.livingIds, isStoryPrivate),
      ...openFactSources(person, documents, isOpenAddress),
      ...openSearch(person, isStoryPrivate),
    };
  });
  const meetings = openMeetings(family, living);
  return {
    branches: family.branches,
    brandLabel: family.brandLabel,
    description: family.description,
    documents,
    hypotheses: openHypotheses(family.hypotheses, closedAddresses, isPrivate),
    indexedRecordYear: family.indexedRecordYear,
    isGuest: true,
    mapAreas: family.mapAreas,
    mapReferences: family.mapReferences,
    meetings,
    people,
    places: usedPlaces(family.places, shownPlaceIds(family, people, meetings)),
    reviewerName: '',
    sourceGroups: [],
    sourceLinks: family.sourceLinks.filter(
      ({ address, title }) => !closedAddresses.has(pageOf(address)) && !isPrivate(title),
    ),
    sourcePages: openPages(family, people, isOpenAddress),
    startPersonId: family.startPersonId,
    surnames: family.surnames,
    updateText: '',
    ...openDiscoveries(family, documents, isPrivate),
  };
}

function bareRelationships(
  relationships: ReadonlyArray<Relationship>,
  livingIds: ReadonlySet<string> | null = null,
): ReadonlyArray<Relationship> {
  return relationships.flatMap(({ kind, partnerId }) => {
    if (partnerId == null) {
      return [];
    }
    const isEndShown = livingIds != null && !livingIds.has(partnerId);
    const isEndHidden = kind === RelationshipKind.FORMER_SPOUSE && !isEndShown;
    return [{ kind: isEndHidden ? RelationshipKind.SPOUSE : kind, partnerId }];
  });
}

function closedAddressesOf(
  { documents }: Family,
  open: ReadonlyArray<FamilyDocument>,
): ReadonlySet<string> {
  const openIds = new Set(open.map(({ id }) => id));
  return new Set(
    documents.flatMap(({ address, id }) => (openIds.has(id) ? [] : [pageOf(address)])),
  );
}

function closedRelationships(
  { relationships }: Person,
  livingIds: ReadonlySet<string>,
): Partial<Person> {
  return { hasClosedMarriages: true, relationships: bareRelationships(relationships, livingIds) };
}

function deceasedPerson(
  person: Person,
  { livingIds, partnersOfLiving }: LivingPeople,
  isPrivate: TextCheck,
  isPrivateStory: TextCheck,
): Person {
  const { details = [], notes, origin, places = [], sources = [] } = person;
  const hasLivingPartner =
    partnersOfLiving.has(person.id) || partnersOf(person).some((id) => livingIds.has(id));
  const marriage = hasLivingPartner ? undefined : openText(person.marriage, isPrivate);
  return {
    ...livingPerson(person),
    ...openTexts(person, isPrivate),
    ...(hasLivingPartner
      ? closedRelationships(person, livingIds)
      : openRelationships(person, isPrivateStory)),
    ...(marriage != null && { marriage }),
    ...openProofs(person, marriage != null),
    ...openRelatives(person, livingIds),
    ...(origin != null && { origin: openOrigin(origin, isPrivate) }),
    details: details.filter(
      ({ fact, label, text }) =>
        !(hasLivingPartner && marriageFacts.has(fact)) &&
        !isPrivateStory(label) &&
        !isPrivateStory(text),
    ),
    isDeceased: true,
    links: person.links.filter(
      ({ isInDocuments, title }) => isInDocuments !== true && !isPrivate(title),
    ),
    mentions: openMentions(person, isPrivateStory),
    notes: notes.filter((note) => !isPrivateStory(note)),
    places: places.flatMap(({ reason, ...shown }) => {
      const { fact, label, place } = shown;
      const isOpen =
        (!hasLivingPartner || ownFacts.has(fact)) && !isPrivate(label) && !isPrivate(place);
      const isReasonOpen = reason != null && !isPrivateStory(reason);
      return isOpen ? [{ ...shown, ...(isReasonOpen && { reason }) }] : [];
    }),
    proof: person.proof,
    shortBirth: person.shortBirth,
    sources: sources.filter((source) => !isPrivate(source)),
  };
}

function isOpenDocument(
  document: FamilyDocument,
  livingIds: ReadonlySet<string>,
  isPrivate: TextCheck,
): boolean {
  const { kind, location, modernText, ownerIds, passages, people, sheets, thumbnail, title } =
    document;
  const named = passages.flatMap(({ lines }) =>
    lines.flatMap(({ names = [] }) => names.map((name) => name.personId)),
  );
  const files = [thumbnail, ...sheets.map(({ file }) => file)];
  const texts = [
    [kind, location, modernText, title],
    passages.flatMap(({ lines }) => lines.map(({ text }) => text)),
  ].flat();
  return (
    files.every((file) => openDocuments.has(FILE_PATTERN.exec(file)?.groups?.id ?? '')) &&
    ![ownerIds, people, named].flat().some((id) => livingIds.has(id)) &&
    !texts.some((text) => isPrivate(text))
  );
}

function livingPerson(person: Person): Person {
  const { children, father, generation, id, isCollateral, isPlaceholder } = person;
  const { mother, name, relationships, sex, siblings } = person;
  return {
    children,
    generation,
    id,
    links: [],
    name,
    notes: [],
    proof: Proof.FAMILY,
    relationships: bareRelationships(relationships),
    shortBirth: '',
    ...(father != null && { father }),
    ...(isCollateral != null && { isCollateral }),
    ...(isPlaceholder != null && { isPlaceholder }),
    ...(mother != null && { mother }),
    ...(sex != null && { sex }),
    ...(siblings != null && { siblings }),
  };
}

function livingOf({ people }: Family): LivingPeople {
  const living = livingPeople(people);
  return {
    livingIds: new Set(living.map(({ id }) => id)),
    partnersOfLiving: new Set(living.flatMap((person) => partnersOf(person))),
  };
}

function openDocument(document: FamilyDocument): FamilyDocument {
  const { address, id, isClue, kind, location, modernText, ownerIds } = document;
  const { passages, people, sheets, summaryLinks, thumbnail, title, year } = document;
  return {
    address,
    id,
    kind,
    location,
    modernText,
    ownerIds,
    passages,
    people,
    sheets,
    thumbnail,
    title,
    year,
    ...(isClue != null && { isClue }),
    ...(summaryLinks != null && { summaryLinks }),
  };
}

function openDocumentsOf(
  { documents }: Family,
  livingIds: ReadonlySet<string>,
  isPrivate: TextCheck,
): ReadonlyArray<FamilyDocument> {
  const open: FamilyDocument[] = [];
  for (const document of documents) {
    if (!isOpenDocument(document, livingIds, isPrivate)) {
      continue;
    }
    open.push(openDocument(document));
  }
  return open;
}

function openHypotheses(
  hypotheses: ReadonlyArray<Hypothesis>,
  closedAddresses: ReadonlySet<string>,
  isPrivate: TextCheck,
): ReadonlyArray<Hypothesis> {
  return hypotheses.flatMap((hypothesis) => {
    const { bodyHtml, title } = hypothesis;
    const openHtml = bodyHtml.replaceAll(ANCHOR_PATTERN, (anchor, address: string) =>
      closedAddresses.has(pageOf(address)) ? '' : anchor,
    );
    return isPrivate(bodyHtml) || isPrivate(title) ? [] : [{ ...hypothesis, bodyHtml: openHtml }];
  });
}

function openRelatives(
  { isMotherUndisclosed, siblingProof, siblings = [] }: Person,
  livingIds: ReadonlySet<string>,
): Partial<Person> {
  const isSiblingAlive = siblings.some((id) => livingIds.has(id));
  return {
    ...(isMotherUndisclosed != null && { isMotherUndisclosed }),
    ...(siblingProof != null && !isSiblingAlive && { siblingProof }),
  };
}

function openRelationships(person: Person, isPrivate: TextCheck): Partial<Person> {
  const { relationships } = person;
  const texts = relationships.flatMap((relationship) => {
    const { end, name, note, otherChildren = [] } = relationship;
    const outside = name == null ? [] : [name, relationship.date, relationship.place];
    return [end, note, otherChildren, outside].flat();
  });
  return texts.some((text) => text != null && isPrivate(text))
    ? closedRelationships(person, new Set())
    : { relationships };
}

function openMeetings({ meetings }: Family, { livingIds }: LivingPeople): ReadonlyArray<Meeting> {
  return meetings.filter(({ father, mother }) => !livingIds.has(father) && !livingIds.has(mother));
}

function openMentions({ mentions = [] }: Person, isPrivate: TextCheck): ReadonlyArray<Mention> {
  return mentions.filter(({ title }) => !isPrivate(title));
}

function openOrigin({ kind, placeId, sentence, year }: Origin, isPrivate: TextCheck): Origin {
  return {
    placeId,
    ...(kind != null && { kind }),
    ...(sentence != null && !isPrivate(sentence) && { sentence }),
    ...(year != null && { year }),
  };
}

function openProofs(person: Person, hasMarriage: boolean): Partial<Person> {
  const { baptismProof, birthProof, deathProof, marriageProof, familyParent, parentageProof } =
    person;
  return {
    ...(baptismProof != null && { baptismProof }),
    ...(birthProof != null && { birthProof }),
    ...(deathProof != null && { deathProof }),
    ...(familyParent != null && { familyParent }),
    ...(hasMarriage && marriageProof != null && { marriageProof }),
    ...(parentageProof != null && { parentageProof }),
  };
}

function openText(text: string | undefined, isPrivate: TextCheck): string | undefined {
  const withoutAsides = text?.replaceAll(ASIDE_PATTERN, '');
  return [text, withoutAsides].find((candidate) => candidate != null && !isPrivate(candidate));
}

function openTexts(person: Person, isPrivate: TextCheck): Partial<Person> {
  const open = (text: string | undefined): string | undefined => openText(text, isPrivate);
  const baptism = open(person.baptism);
  const birth = open(person.birth);
  const death = open(person.death);
  const place = open(person.place);
  const registry = open(person.registry);
  const shortDeath = open(person.shortDeath);
  return {
    ...(baptism != null && { baptism }),
    ...(birth != null && { birth }),
    ...(death != null && { death }),
    ...(place != null && { place }),
    ...(registry != null && { registry }),
    ...(shortDeath != null && { shortDeath }),
  };
}

function pageOf(address: string): string {
  const [page = address] = RECORD_PATTERN.exec(address) ?? [];
  return page;
}

function partnersOf({ relationships }: Person): ReadonlyArray<string> {
  return relationships.flatMap(({ partnerId }) => partnerId ?? []);
}

function shownPlaceIds(
  { places: known }: Family,
  people: ReadonlyArray<Person>,
  meetings: ReadonlyArray<Meeting>,
): ReadonlyArray<string | undefined> {
  return [
    people.map(({ origin }) => origin?.placeId),
    meetings.map(({ placeId }) => placeId),
    people.flatMap(({ places = [] }) =>
      places.map(({ place }) => knownPlace(known, place)?.placeId),
    ),
  ].flat();
}

function usedPlaces(
  places: Readonly<Record<string, Place>>,
  usedIds: ReadonlyArray<string | undefined>,
): Readonly<Record<string, Place>> {
  const kept = new Set<string>();
  for (const usedId of usedIds) {
    let id = usedId;
    while (id != null && !kept.has(id)) {
      kept.add(id);
      id = places[id]?.insideOf;
    }
  }
  return Object.fromEntries(Object.entries(places).filter(([id]) => kept.has(id)));
}

function withOpenLinks(person: Person, closedAddresses: ReadonlySet<string>): Person {
  const links = person.links.filter(({ address }) => !closedAddresses.has(pageOf(address)));
  return { ...person, links };
}

function withOpenRecords(person: Person, documents: ReadonlyArray<FamilyDocument>): Person {
  const openIds = new Set(documents.map(({ id }) => id));
  const relationships = person.relationships.map((relationship) => {
    const documentIds = relationship.documentIds?.filter((id) => openIds.has(id));
    return { ...relationship, ...(documentIds != null && { documentIds }) };
  });
  return { ...person, relationships };
}

type LivingPeople = { livingIds: ReadonlySet<string>; partnersOfLiving: ReadonlySet<string> };
