import type { UnionKind } from '#source/client/family/union-kind';
import type { Point } from '#source/client/motion/curves';
import type { Layout } from '#source/client/tree/layout-types';

export enum CanopySide {
  FATHER = 'father',
  MOTHER = 'mother',
  ROOT = 'root',
}

export enum CardSetting {
  BARE = 'bare',
  GROUPED = 'grouped',
  LEAFY = 'leafy',
}

export enum ItemKind {
  CLUSTER = 'cluster',
  GROUND = 'ground',
  PERSON = 'person',
  VACANCY = 'vacancy',
}

export enum LimbKind {
  CHILDREN = 'children',
  PARENTS = 'parents',
  SIBLINGS = 'siblings',
}

export enum LimbPart {
  BRANCH = 'branch',
  FORK = 'fork',
  ROOT = 'root',
}

export enum PersonRole {
  COLLATERAL = 'collateral',
  DESCENDANT = 'descendant',
  FATHER = 'father',
  GRANDCHILD = 'grandchild',
  MOTHER = 'mother',
  PARTNER = 'partner',
  ROOT = 'root',
}

export type Bud = {
  isMini: boolean;
  isOpen: boolean;
  key: string;
  label: string;
  ownerId: string;
  reach: ReadonlySet<string>;
  x: number;
  y: number;
};

export type CanopyItem = Ground | PersonCluster | PlacedPerson | Vacancy;

export type CanopyLayout = CanopyParts & Layout;

type CanopyParts = {
  boxes: ReadonlyArray<PersonCluster>;
  buds: ReadonlyArray<Bud>;
  groundY: number;
  limbs: ReadonlyArray<Limb>;
  placedPeople: ReadonlyArray<PlacedPerson>;
  unions: ReadonlyArray<Union>;
  vacancies: ReadonlyArray<Vacancy>;
};

export type Ground = { height: number; kind: ItemKind.GROUND; width: number; x: number; y: number };

export type Limb = {
  childId: string;
  endWidth: number;
  parentId: string;
  part: LimbPart;
  points: ReadonlyArray<Point>;
  startWidth: number;
};

export type PersonCluster = {
  height: number;
  ids: ReadonlyArray<string>;
  isFrameless: boolean;
  kind: ItemKind.CLUSTER;
  ownerId: string;
  width: number;
  x: number;
  y: number;
};

export type PlacedPerson = {
  height: number;
  id: string;
  kind: ItemKind.PERSON;
  level: number;
  ownerId: string | null;
  role: PersonRole;
  setting: CardSetting;
  side: CanopySide;
  width: number;
  x: number;
  y: number;
};

export type Union = { firstId: string; kind: UnionKind; secondId: string };

export type Vacancy = {
  childId: string;
  height: number;
  isFather: boolean;
  kind: ItemKind.VACANCY;
  level: number;
  width: number;
  x: number;
  y: number;
};
