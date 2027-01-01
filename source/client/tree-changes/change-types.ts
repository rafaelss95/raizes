import type { TextPart } from '#source/client/family/document-text';
import type { FamilyDocument, Godparent, Proof, Sex } from '#source/client/family/family-types';

export enum ChangeKind {
  ADDITION = 'addition',
  DOCUMENT = 'document',
  EDIT = 'edit',
  HYPOTHESIS = 'hypothesis',
  LINK = 'link',
  REDO = 'redo',
  TEXT = 'text',
  UNDO = 'undo',
}

export enum FactField {
  BAPTISM = 'baptism',
  BIRTH = 'birth',
  DEATH = 'death',
  MARRIAGE = 'marriage',
}

export enum Relation {
  CHILD = 'child',
  COMPANION = 'companion',
  FATHER = 'father',
  MOTHER = 'mother',
  SIBLING = 'sibling',
  SPOUSE = 'spouse',
}

export type AddedPerson = {
  facts: PersonFacts;
  id: string;
  isDeceased: boolean;
  name: string;
  notes: ReadonlyArray<string>;
  parentageProof: Proof | null;
  sex: Sex | null;
};

export type Addition = {
  isCouple: boolean;
  kind: ChangeKind.ADDITION;
  otherParentId: string | null;
  person: AddedPerson;
  relation: Relation;
  relativeId: string;
};

type ChangeAuthor = {
  authorId: string | null;
  createdAt: string;
  email: string;
  id: string;
  isOwn: boolean;
  suggestedBy: string;
  suggestedByEmail: string;
  suggestionId: string;
};

export type DocumentAddition = { document: FamilyDocument; kind: ChangeKind.DOCUMENT };

export type Edit = { kind: ChangeKind.EDIT; people: ReadonlyArray<PersonEdit> };

type EntryChange = { change: StatusChange | TreeChange };

export type FactValue = { card: string; place: string; proof: Proof | null; text: string };

export type HypothesisRemoval = {
  hypothesisId: string;
  kind: ChangeKind.HYPOTHESIS;
  title: string;
};

export type LinkEnds = { personId: string; relativeIds: ReadonlyArray<string> };

export type LinkRemoval = LinkEnds & RemovalReason;

export type NoteChanges = {
  added: ReadonlyArray<string>;
  edited: ReadonlyArray<NoteEdit>;
  removed: ReadonlyArray<string>;
};

type NoteEdit = { after: string; before: string };

export type PersonEdit = {
  base: PersonValues;
  notes: NoteChanges;
  personId: string;
  values: PersonValues;
};

export type PersonFacts = Readonly<Partial<Record<FactField, FactValue>>>;

export type PersonValues = {
  facts: PersonFacts;
  godparents?: ReadonlyArray<Godparent>;
  isDeceased?: boolean;
  name?: string;
  parentageProof?: Proof | null;
  sex?: Sex | null;
};

type RemovalReason = { kind: ChangeKind.LINK; reason: string };

export type StatusChange = { changeId: string; kind: ChangeKind.REDO | ChangeKind.UNDO };

export type TextCorrection = {
  base: string;
  documentId: string;
  kind: ChangeKind.TEXT;
  part: TextPart;
  text: string;
  title: string;
};

export type TreeChange =
  | Addition
  | DocumentAddition
  | Edit
  | HypothesisRemoval
  | LinkRemoval
  | TextCorrection;

export type TreeEntry = ChangeAuthor & EntryChange;
