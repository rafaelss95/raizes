import type {
  Branch,
  Family,
  FamilyDocument,
  Hypothesis,
  Person,
  Place,
} from '#source/client/family/family-types';
import type { KnownLevels } from '#source/client/family/level-moves';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';

export enum MatchClue {
  CHILD_NAME = 'child-name',
  DATE = 'date',
  DESCENDANT_NAME = 'descendant-name',
  GODPARENT = 'godparent',
  HOUSEHOLD = 'household',
  OCCUPATION = 'occupation',
  PARENT_NAME = 'parent-name',
  PLACE = 'place',
  RELATIVE = 'relative',
  SHARED_NAME = 'shared-name',
  SIBLING = 'sibling',
  SPOUSE = 'spouse',
  TESTIMONY = 'testimony',
}

export const computedFamilyFields = [
  'brandLabel',
  'description',
  'reviewerName',
  'updateText',
] as const;
const computedHypothesisFields = ['badge', 'branch'] as const;
export const computedPersonFields = [
  'children',
  'generation',
  'isCollateral',
  'shortBirth',
  'shortDeath',
] as const;

export function storedFamilyOrNull(text: string): StoredFamily | null {
  const stored = parsedJson(text);
  return isStoredFamily(stored) ? stored : null;
}

function isStoredFamily(value: unknown): value is StoredFamily {
  return (
    isRecord(value) &&
    [value.branches, value.documents, value.hypotheses, value.people].every((list) =>
      Array.isArray(list),
    ) &&
    isRecord(value.places)
  );
}

type ComputedFamilyField = (typeof computedFamilyFields)[number];

type ComputedHypothesisField = (typeof computedHypothesisFields)[number];

type ComputedPersonField = (typeof computedPersonFields)[number];

type ParentSources = { id: string; sources: ReadonlyArray<string> };

type StoredBranch = Omit<Branch, 'explanation'>;

export type StoredDocument = Omit<FamilyDocument, 'thumbnail'> & WrittenThumbnail;

export type StoredFamily = Omit<Family, ComputedFamilyField | keyof StoredLists> & StoredLists;

export type StoredHypothesis = Omit<Hypothesis, ComputedHypothesisField> & WrittenBranch;

type StoredLists = {
  branches: ReadonlyArray<StoredBranch>;
  documents: ReadonlyArray<StoredDocument>;
  hypotheses: ReadonlyArray<StoredHypothesis>;
  knownLevels?: KnownLevels;
  people: ReadonlyArray<StoredPerson>;
  places: Readonly<Record<string, StoredPlace>>;
};

export type StoredPerson = Omit<Person, ComputedPersonField> & WrittenProof;

export type StoredPlace = Omit<Place, keyof WrittenPlaceTexts> & WrittenPlaceTexts;

type WrittenBranch = { branch?: string };

type WrittenPlaceTexts = { fromText?: string; inText?: string };

type WrittenProof = {
  matchClues?: ReadonlyArray<MatchClue>;
  parentSources?: ReadonlyArray<ParentSources>;
};

type WrittenThumbnail = { thumbnail?: string };
