import type { Family, Person, Proof } from '#source/client/family/family-types';
import type { PathLink } from '#source/client/family/proven-path';
import { viewState } from '#source/client/app/view-state';
import { currentViewerId } from '#source/client/app/viewer';
import { rememberedByFamily, rememberedByPerson } from '#source/client/family/family-memory';
import { family, findPerson, isGuest, isKnownPerson } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import {
  isWeakLevel,
  levelOf,
  LinkLevel,
  parentLevel,
  weakLevelBetween,
} from '#source/client/family/link-level';
import { pathsFrom } from '#source/client/family/proven-path';
import {
  childIds,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';

export const firmestFirst = [
  LinkLevel.DOCUMENT,
  LinkLevel.FAMILY,
  LinkLevel.VERY_PROBABLE,
  LinkLevel.PROBABLE,
] as const;
const listingPeople = rememberedByFamily(() => {
  const listed = family().people.flatMap(({ id, siblings = [] }) =>
    [...new Set(siblings)].map((sibling) => ({ id, sibling })),
  );
  return groupedBy(listed, ({ sibling }) => sibling);
});
const levelsToParents = rememberedByPerson(
  (childId): ReadonlyMap<string, LinkLevel> =>
    new Map(parentIds(childId).map((parentId) => [parentId, readLinkLevel({ childId, parentId })])),
);
const relativesOf = rememberedByPerson((id): ReadonlyArray<Relative> =>
  [
    partnerIds(id).map((partnerId) => ({ id: partnerId, level: unionLevel(id, partnerId) })),
    parentIds(id).map((parentId) => ({
      id: parentId,
      level: linkLevel({ childId: id, parentId }),
    })),
    childIds(id).map((childId) => ({ id: childId, level: linkLevel({ childId, parentId: id }) })),
    siblingIds(id).flatMap((siblingId) => {
      const levels = siblingLevels(id, siblingId);
      const isHidden = isGuest() && levels.length === 0;
      return isHidden ? [] : [{ id: siblingId, level: weakestOf(levels) }];
    }),
  ].flat(),
);
let known: KnownLevels | null = null;

export function isUnproven(id: string): boolean {
  return isWeakLevel(pathLevel(id));
}

export function marriageProofBetween(id: string, partnerId: string): Proof | null {
  return onlyMarriageProof(findPerson(partnerId)) ?? onlyMarriageProof(findPerson(id));
}

export function pathLevel(id: string): LinkLevel | null {
  const isClosed = isGuest() && findPerson(id)?.isDeceased !== true;
  return isClosed ? null : (levelsFrom(pathStartId()).get(id) ?? null);
}

export function pathStartId(): string {
  const viewerId = currentViewerId();
  return isKnownPerson(viewerId) ? viewerId : viewState.rootId;
}

export function linkLevel({ childId, parentId }: PathLink): LinkLevel {
  return levelsToParents(childId).get(parentId) ?? readLinkLevel({ childId, parentId });
}

export function weakestOf(levels: ReadonlyArray<LinkLevel>): LinkLevel {
  return firmestFirst.findLast((level) => levels.includes(level)) ?? LinkLevel.DOCUMENT;
}

function isWeaker(one: LinkLevel, other: LinkLevel): boolean {
  return firmestFirst.indexOf(one) > firmestFirst.indexOf(other);
}

function levelsFrom(startId: string): ReadonlyMap<string, LinkLevel> {
  if (known?.family !== family() || known.startId !== startId) {
    known = { family: family(), levels: readLevels(startId), startId };
  }
  return known.levels;
}

function onlyMarriageProof(person: Person | null): Proof | null {
  const isOnlyUnion = person != null && person.relationships.length <= 1;
  return isOnlyUnion ? (person.marriageProof ?? null) : null;
}

function readLinkLevel({ childId, parentId }: PathLink): LinkLevel {
  return (
    weakLevelBetween(parentId, childId) ?? parentLevel(parentId, childId) ?? LinkLevel.DOCUMENT
  );
}

function readLevels(startId: string): ReadonlyMap<string, LinkLevel> {
  const pathTo = pathsFrom(startId);
  const levels = new Map<string, LinkLevel>();
  for (const { id } of family().people) {
    const path = pathTo(id);
    if (path == null) {
      continue;
    }
    levels.set(id, weakestOf(path.map((link) => linkLevel(link))));
  }
  for (const level of firmestFirst) {
    spreadLevel(levels, level);
  }
  return levels;
}

function siblingIds(id: string): ReadonlyArray<string> {
  const listedPeople = listingPeople().get(id) ?? [];
  return [...new Set([listedPeople.map((person) => person.id), siblingsWithoutParents(id)].flat())];
}

function siblingLevels(oneId: string, otherId: string): ReadonlyArray<LinkLevel> {
  const pairs = [
    [findPerson(oneId), otherId],
    [findPerson(otherId), oneId],
  ] as const;
  return pairs.flatMap(([person, siblingId]) =>
    person?.siblingProof != null && person.siblings?.includes(siblingId) === true
      ? [levelOf(person.siblingProof)]
      : [],
  );
}

function spreadLevel(levels: Map<string, LinkLevel>, limit: LinkLevel): void {
  for (const [id, level] of levels) {
    if (isWeaker(level, limit)) {
      continue;
    }
    for (const relative of relativesOf(id)) {
      if (levels.has(relative.id) || isWeaker(relative.level, limit)) {
        continue;
      }
      levels.set(relative.id, weakestOf([level, relative.level]));
    }
  }
}

function unionLevel(id: string, partnerId: string): LinkLevel {
  const partner = findPerson(partnerId);
  const marriageProof = marriageProofBetween(id, partnerId);
  if (marriageProof != null) {
    return levelOf(marriageProof);
  }
  return partner == null || levelOf(partner.proof) === LinkLevel.DOCUMENT
    ? LinkLevel.DOCUMENT
    : LinkLevel.FAMILY;
}

type KnownLevels = { family: Family; levels: ReadonlyMap<string, LinkLevel>; startId: string };

type Relative = { id: string; level: LinkLevel };
