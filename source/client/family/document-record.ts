export enum DocumentFactKind {
  BAPTISM = 'baptism',
  BIRTH = 'birth',
  BURIAL = 'burial',
  DEATH = 'death',
  MARRIAGE = 'marriage',
  RECORD = 'record',
}

export enum DocumentRole {
  AUTHOR = 'author',
  BAPTIZED = 'baptized',
  BRIDE = 'bride',
  CHILD = 'child',
  CLERK = 'clerk',
  DECEASED = 'deceased',
  ENSLAVED = 'enslaved',
  FATHER = 'father',
  GODFATHER = 'godfather',
  GODMOTHER = 'godmother',
  GRANDFATHER = 'grandfather',
  GRANDMOTHER = 'grandmother',
  GROOM = 'groom',
  HEAD = 'head',
  HEIR = 'heir',
  INFORMANT = 'informant',
  MENTIONED = 'mentioned',
  MOTHER = 'mother',
  NEWBORN = 'newborn',
  PRIEST = 'priest',
  RELATIVE = 'relative',
  RESIDENT = 'resident',
  SIBLING = 'sibling',
  SPOUSE = 'spouse',
  SUBJECT = 'subject',
  WITNESS = 'witness',
}

export enum Filiation {
  ILLEGITIMATE = 'illegitimate',
  LEGITIMATE = 'legitimate',
  NATURAL = 'natural',
}

export enum MaritalStatus {
  MARRIED = 'married',
  SINGLE = 'single',
  WIDOWED = 'widowed',
}

export enum MatterKind {
  ARREST = 'arrest',
  ARREST_ORDER = 'arrest-order',
  COMPLAINTS = 'complaints',
  INHERITANCE = 'inheritance',
  INQUIRY = 'inquiry',
  PRIESTHOOD = 'priesthood',
  RAID = 'raid',
  SLAVERY = 'slavery',
  STOPPED_CASE = 'stopped-case',
}

export enum MistakeKind {
  INDEX = 'index',
  PAPER = 'paper',
  PRINT = 'print',
}

export enum UnreadField {
  AGE = 'age',
  BIRTHPLACE = 'birthplace',
  MARITAL_STATUS = 'maritalStatus',
  NAME = 'name',
  OCCUPATION = 'occupation',
  RESIDENCE = 'residence',
}

export type CitedPerson = {
  age?: string;
  birthplace?: WrittenPlace;
  filiation?: Filiation;
  id: string;
  isDeceased?: boolean;
  maritalStatus?: MaritalStatus;
  match?: PersonMatch;
  name: string;
  occupation?: string;
  of?: string;
  places: ReadonlyArray<PassageLines>;
  residence?: WrittenPlace;
  role: DocumentRole;
  unread?: ReadonlyArray<UnreadField>;
};

export type DocumentFact = {
  date?: string;
  kind: DocumentFactKind;
  of?: string;
  place?: WrittenPlace;
  places: ReadonlyArray<PassageLines>;
};

export type DocumentMatter = { kind: MatterKind; placeId?: string; text: string; year?: string };

export type DocumentMistake = {
  kind: MistakeKind;
  personIds: ReadonlyArray<string>;
  proof: string;
  right: string;
  written: string;
};

export type DocumentRecord = {
  facts: ReadonlyArray<DocumentFact>;
  matters?: ReadonlyArray<DocumentMatter>;
  mistakes?: ReadonlyArray<DocumentMistake>;
  people: ReadonlyArray<CitedPerson>;
};

export type Mention = { title: string; year: string };

export type OldWord = { meaning: string; term: string };

export type PassageLines = { firstLine: number; lastLine: number; passage: number };

export type PersonLink = { address: string; title: string };

type PersonMatch = { isProbable?: boolean; personId: string; reason?: string };

export type SourcePage = { address: string; text: string };

export type ToldFiliation = { documentId?: string; paper: string; told: Filiation };

export type WrittenPlace = { name: string; placeId?: string };
