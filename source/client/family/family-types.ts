export enum LifeFact {
  BAPTISM = 'baptism',
  BIRTH = 'birth',
  BURIAL = 'burial',
  DEATH = 'death',
  LATER_MARRIAGE = 'later-marriage',
  MARRIAGE = 'marriage',
}

export enum Proof {
  BOOK = 'book',
  CERTIFICATE = 'certificate',
  DOCUMENT = 'document',
  FAMILY = 'family',
  INDEXED = 'indexed',
  ORIGINAL = 'original',
  PROBABLE = 'probable',
}

export enum Sex {
  FEMALE = 'female',
  MALE = 'male',
}

export enum FamilySide {
  FATHER = 'father',
  MOTHER = 'mother',
}

export type Box = readonly [number, number, number, number];

export type Branch = {
  basePeople: ReadonlyArray<string>;
  explanation: string;
  id: string;
  name: string;
  side: FamilySide;
};

export type DocumentLine = {
  box: readonly [number, number, number, number, number, number];
  names?: ReadonlyArray<DocumentName>;
  text: string;
};

type DocumentName = { end: number; personId: string; start: number };

export type DocumentPassage = { box: Box; lines: ReadonlyArray<DocumentLine>; sheet: number };

export type DocumentSheet = {
  file: string;
  height: number;
  offset: number;
  page: Box;
  spine: number;
  width: number;
};

export type Family = {
  branches: ReadonlyArray<Branch>;
  brandLabel: string;
  description: string;
  documents: ReadonlyArray<FamilyDocument>;
  hypotheses: ReadonlyArray<Hypothesis>;
  indexedRecordYear: string;
  isGuest?: boolean;
  mapAreas: Readonly<Record<string, ReadonlyArray<string>>>;
  mapReferences: ReadonlyArray<MapReference>;
  meetings: ReadonlyArray<Meeting>;
  people: ReadonlyArray<Person>;
  places: Readonly<Record<string, Place>>;
  reviewerName: string;
  sourceGroups: ReadonlyArray<SourceGroup>;
  sourceLinks: ReadonlyArray<SourceLink>;
  startPersonId: string;
  surnames: ReadonlyArray<string>;
  updateText: string;
  updates?: ReadonlyArray<FamilyUpdate>;
};

export type FamilyDocument = {
  address: string;
  id: string;
  isClue?: boolean;
  kind: string;
  location: string;
  modernText: string;
  partnerId?: string;
  passages: ReadonlyArray<DocumentPassage>;
  people: ReadonlyArray<string>;
  personId: string;
  sheets: ReadonlyArray<DocumentSheet>;
  thumbnail: string;
  title: string;
  year: string;
};

export type FamilyUpdate = {
  authorId?: string;
  createdAt: string;
  detail?: string;
  documentId?: string;
  hypothesisId?: string;
  id: string;
  personId?: string;
  title: string;
};

export type Hypothesis = {
  badge: string;
  bodyHtml: string;
  branch: string;
  id: string;
  isClue: boolean;
  personIds?: ReadonlyArray<string>;
  title: string;
};

type MapReference = { name: string; position: readonly [number, number]; scale: number };

export type MarriageRecord = {
  date?: string;
  documentIds?: ReadonlyArray<string>;
  end?: string;
  isChildless?: boolean;
  name?: string;
  note?: string;
  otherChildren?: ReadonlyArray<string>;
  partnerId?: string;
  place?: string;
  proof?: Proof;
};

export type Meeting = { father: string; mother: string; placeId: string; year?: string };

export type Origin = {
  isBirthplace?: boolean;
  isHome?: boolean;
  placeId: string;
  sentence?: string;
  year?: string;
};

export type Person = {
  baptism?: string;
  baptismProof?: Proof;
  birth?: string;
  birthProof?: Proof;
  children: ReadonlyArray<string>;
  death?: string;
  deathProof?: Proof;
  details?: ReadonlyArray<PersonDetail>;
  familyParent?: string;
  father?: string;
  formerSpouses?: ReadonlyArray<string>;
  generation: number;
  hasClosedMarriages?: boolean;
  id: string;
  isCollateral?: boolean;
  isDeceased?: boolean;
  isMotherUndisclosed?: boolean;
  isPlaceholder?: boolean;
  links: ReadonlyArray<PersonLink>;
  marriage?: string;
  marriageProof?: Proof;
  marriages?: ReadonlyArray<MarriageRecord>;
  mother?: string;
  name: string;
  notes: ReadonlyArray<string>;
  origin?: Origin;
  parentageProof?: Proof;
  partner?: string;
  place?: string;
  places?: ReadonlyArray<PersonPlace>;
  proof: Proof;
  registry?: string;
  researchIds?: ReadonlyArray<string>;
  searchNames?: ReadonlyArray<string>;
  sex?: Sex;
  shortBirth: string;
  shortDeath?: string;
  siblingProof?: Proof;
  siblings?: ReadonlyArray<string>;
  sources?: ReadonlyArray<string>;
  spouses: ReadonlyArray<string>;
};

export type PersonDetail = { fact?: LifeFact; label: string; text: string };

export type PersonLink = { address: string; isInDocuments?: boolean; title: string };

export type PersonPlace = {
  fact?: LifeFact;
  isProbable?: boolean;
  label: string;
  place: string;
  reason?: string;
};

export type Place = {
  area?: string;
  fromText: string;
  inText: string;
  insideOf?: string;
  name: string;
  position: readonly [number, number];
  records?: string;
  state?: string;
  toText?: string;
};

type SourceGroup = { items: ReadonlyArray<SourceItem>; title: string };

export type SourceItem = { detail?: string; text: string };

export type SourceLink = { address: string; id: string; site: string; title: string };
