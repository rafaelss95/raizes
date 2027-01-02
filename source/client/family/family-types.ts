import type { DocumentAccess } from '#source/client/family/document-access';
import type { DocumentRecord, Filiation } from '#source/client/family/document-record';
import type { Portrait } from '#source/client/family/portrait';

export enum DiscoveryTopic {
  ABROAD = 'abroad',
  CRIME = 'crime',
  DISPUTE = 'dispute',
  KIN = 'kin',
  LIFE = 'life',
  NICKNAME = 'nickname',
  SLAVERY = 'slavery',
  WORK = 'work',
}

export enum Evidence {
  BOOK = 'book',
  COPY = 'copy',
  MATCH = 'match',
  PAPERS = 'papers',
}

export enum InquiryStepKind {
  ANSWERED = 'answered',
  FOUND = 'found',
  NOT_FOUND = 'not-found',
  RECEIVED = 'received',
  REFUSED = 'refused',
  RETURNED = 'returned',
  SENT = 'sent',
}

export enum LifeFact {
  BAPTISM = 'baptism',
  BIRTH = 'birth',
  BURIAL = 'burial',
  DEATH = 'death',
  LATER_MARRIAGE = 'later-marriage',
  MARRIAGE = 'marriage',
}

export enum OriginKind {
  BIRTHPLACE = 'birthplace',
  HOME = 'home',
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

export enum RecordName {
  LONGEST_LIFE = 'longest-life',
  MOST_MARRIAGES = 'most-marriages',
  OLDEST_BIRTH = 'oldest-birth',
  OLDEST_DOCUMENT = 'oldest-document',
  YOUNGEST_MARRIAGE = 'youngest-marriage',
}

export enum RelationshipKind {
  COMPANION = 'companion',
  FORMER_SPOUSE = 'former-spouse',
  SPOUSE = 'spouse',
}

export enum ScaleLevel {
  CONFIRMED = 'confirmed',
  PROBABLE = 'probable',
  VERY_PROBABLE = 'very-probable',
}

export enum SearchOutcome {
  ASKED = 'asked',
  CLUE = 'clue',
  DISCARDED = 'discarded',
  EMPTY = 'empty',
  FOUND = 'found',
}

export enum Sex {
  FEMALE = 'female',
  MALE = 'male',
}

export enum SubjectKind {
  DOCUMENT = 'document',
  HYPOTHESIS = 'hypothesis',
  LEVELS = 'levels',
  PERSON = 'person',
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
  isSearchPriority?: boolean;
  name: string;
  side: FamilySide;
};

export type Discovery = {
  account?: string;
  documentIds: ReadonlyArray<string>;
  id: string;
  label: string;
  personIds: ReadonlyArray<string>;
  text: string;
  title: string;
  topic: DiscoveryTopic;
  warning?: string;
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

export type FactSources = Readonly<Partial<Record<LifeFact, ReadonlyArray<string>>>>;

export type Family = {
  branches: ReadonlyArray<Branch>;
  brandLabel: string;
  description: string;
  discoveries?: ReadonlyArray<Discovery>;
  documents: ReadonlyArray<FamilyDocument>;
  hypotheses: ReadonlyArray<Hypothesis>;
  indexRecords: ReadonlyArray<IndexRecord>;
  inquiries?: ReadonlyArray<Inquiry>;
  isGuest?: boolean;
  levelChanges?: ReadonlyArray<LevelChange>;
  mapAreas: Readonly<Record<string, ReadonlyArray<string>>>;
  mapReferences: ReadonlyArray<MapReference>;
  meetings: ReadonlyArray<Meeting>;
  people: ReadonlyArray<Person>;
  places: Readonly<Record<string, Place>>;
  recordRemarks?: ReadonlyArray<RecordRemark>;
  reviewerName: string;
  searches?: ReadonlyArray<Search>;
  sourcePages?: ReadonlyArray<SourcePage>;
  startPersonId: string;
  surnames: ReadonlyArray<string>;
  updateText: string;
  updates?: ReadonlyArray<FamilyUpdate>;
};

export type FamilyDocument = {
  access?: DocumentAccess;
  address: string;
  id: string;
  isClue?: boolean;
  kind: string;
  location: string;
  modernText: string;
  ownerIds: ReadonlyArray<string>;
  passages: ReadonlyArray<DocumentPassage>;
  people: ReadonlyArray<string>;
  record?: DocumentRecord;
  sheetAddresses?: ReadonlyArray<string>;
  sheets: ReadonlyArray<DocumentSheet>;
  summaryLinks?: ReadonlyArray<SummaryLink>;
  thumbnail: string;
  title: string;
  todayText?: TodayText;
  year: string;
};

export type FamilyUpdate = {
  authorId?: string;
  createdAt: string;
  detail?: string;
  id: string;
  subject?: UpdateSubject;
  title: string;
};

export type Godparent = GodparentDetails & (GodparentInTree | GodparentOutsideTree);

type GodparentDetails = { isProbable?: boolean; note?: string; spouse?: string };

type GodparentInTree = { name?: never; personId: string };

type GodparentOutsideTree = { name: string; personId?: never };

export type Hypothesis = {
  badge: string;
  bodyHtml: string;
  branch: string;
  id: string;
  isClue: boolean;
  personIds?: ReadonlyArray<string>;
  title: string;
};

export type IndexRecord = {
  address: string;
  id: string;
  kind: string;
  location: string;
  ownerIds: ReadonlyArray<string>;
  people: ReadonlyArray<string>;
  title: string;
  year: string;
};

export type Inquiry = {
  contacts?: ReadonlyArray<InquiryContact>;
  cost?: string;
  id: string;
  institution: string;
  nextStep: string;
  personIds: ReadonlyArray<string>;
  steps: ReadonlyArray<InquiryStep>;
  topic: string;
};

type InquiryContact = { email: string; name?: string };

export type InquiryStep = { date: string; kind: InquiryStepKind; text?: string };

export type LevelChange = {
  after: ScaleLevel;
  before: ScaleLevel;
  childId: string;
  createdAt: string;
  parentId: string;
};

type MapReference = { name: string; position: readonly [number, number]; scale: number };

export type Meeting = { father: string; mother: string; placeId: string; year?: string };

export type Mention = { title: string; year: string };

export type OldWord = { meaning: string; term: string };

export type Origin = { kind?: OriginKind; placeId: string; sentence?: string; year?: string };

type PartnerInTree = { name?: never; partnerId: string };

type PartnerOutsideTree = {
  date?: string;
  name: string;
  partnerId?: never;
  place?: string;
  proof?: Proof;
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
  factSources?: FactSources;
  familyParent?: string;
  father?: string;
  filiations?: ReadonlyArray<ToldFiliation>;
  generation: number;
  godchildren?: ReadonlyArray<Godparent>;
  godparents?: ReadonlyArray<Godparent>;
  hasClosedMarriages?: boolean;
  id: string;
  isCollateral?: boolean;
  isDeceased?: boolean;
  isMotherUndisclosed?: boolean;
  isPlaceholder?: boolean;
  links: ReadonlyArray<PersonLink>;
  marriage?: string;
  marriageProof?: Proof;
  mentions?: ReadonlyArray<Mention>;
  mother?: string;
  name: string;
  notes: ReadonlyArray<string>;
  origin?: Origin;
  parentageEvidence?: Evidence;
  parentageProof?: Proof;
  place?: string;
  places?: ReadonlyArray<PersonPlace>;
  portrait?: Portrait;
  proof: Proof;
  registry?: string;
  relationships: ReadonlyArray<Relationship>;
  researchIds?: ReadonlyArray<string>;
  searchHint?: string;
  searchNames?: ReadonlyArray<string>;
  sex?: Sex;
  shortBirth: string;
  shortDeath?: string;
  siblingProof?: Proof;
  siblings?: ReadonlyArray<string>;
  sources?: ReadonlyArray<string>;
  strongerParent?: StrongerParent;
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

export type RecordRemark = {
  record: RecordName;
  subjectId: string;
  text?: string;
  warning?: string;
};

export type Relationship = RelationshipInTree | RelationshipOutsideTree;

type RelationshipDetails = {
  documentIds?: ReadonlyArray<string>;
  end?: string;
  isChildless?: boolean;
  kind: RelationshipKind;
  note?: string;
  otherChildren?: ReadonlyArray<string>;
};

type RelationshipInTree = PartnerInTree & RelationshipDetails;

export type RelationshipOutsideTree = PartnerOutsideTree & RelationshipDetails;

export type Search = {
  address?: string;
  createdAt: string;
  names?: ReadonlyArray<string>;
  outcome: SearchOutcome;
  personIds: ReadonlyArray<string>;
  place?: string;
  text: string;
  title?: string;
  years?: string;
};

export type SourcePage = { address: string; text: string };

type StrongerParent = { evidence: Evidence; id: string };

export type SummaryLink = TextPlace & Pick<DocumentLine, 'text'>;

export type TextPlace = { firstLine: number; lastLine: number; passage: number };

export type TodaySentence = { places: ReadonlyArray<TextPlace>; text: string };

export type TodayText = {
  isPartial?: boolean;
  sentences: ReadonlyArray<TodaySentence>;
  terms?: ReadonlyArray<OldWord>;
};

export type ToldFiliation = { documentId?: string; paper: string; told: Filiation };

export type UpdateSubject = { id: string; kind: SubjectKind };
