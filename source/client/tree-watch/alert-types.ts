import type { UpdateSubject } from '#source/client/family/family-types';

export enum AlertKind {
  AGE_IN_DOCUMENT = 'age-in-document',
  CHILD_AFTER_DEATH = 'child-after-death',
  CLOSE_SIBLINGS = 'close-siblings',
  DATE_IN_DOCUMENT = 'date-in-document',
  EARLY_MARRIAGE = 'early-marriage',
  LONG_LIFE = 'long-life',
  MARRIAGE_DATES = 'marriage-dates',
  MISSING_DEATH = 'missing-death',
  OLD_PARENT = 'old-parent',
  REPEATED_PERSON = 'repeated-person',
  WRONG_ORDER = 'wrong-order',
  YOUNG_PARENT = 'young-parent',
}

export enum SideKind {
  AGE = 'age',
  BAPTISM = 'baptism',
  BIRTH = 'birth',
  DEATH = 'death',
  MARRIAGE = 'marriage',
  PERSON = 'person',
  STILL_ALIVE = 'still-alive',
}

type AlertDetails = { amount: number | null; kind: AlertKind };

export type AlertSide = { kind: SideKind; subject: UpdateSubject; text: string };

type ComparedFacts = {
  id: string;
  personIds: ReadonlyArray<string>;
  sides: readonly [AlertSide, AlertSide];
};

export type FoundAlert = ComparedFacts & FoundDetails;

type FoundDetails = { foundAt: string; hasLivingPerson: boolean; title: string };

type SettledMark = { isSettled: boolean };

export type ShownAlert = FoundAlert & SettledMark;

export type TreeAlert = AlertDetails & ComparedFacts;
