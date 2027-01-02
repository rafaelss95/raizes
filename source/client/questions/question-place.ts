import type { Inquiry } from '#source/client/family/family-types';
import type { Journal } from '#source/client/journal/journal-client';
import type { QuestionKinds } from '#source/client/questions/kind-filter';
import type { Question } from '#source/client/questions/questions';
import { currentProfile } from '#source/client/access/access-role';
import { isGuest } from '#source/client/family/family-store';
import { kindsFrom } from '#source/client/questions/kind-filter';
import {
  questionsAddress,
  QuestionTab,
  questionTabFrom,
} from '#source/client/questions/question-tab';
import { questionFor } from '#source/client/questions/questions';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

export const REQUEST_VALUE = 'request';

export enum PlaceKind {
  INQUIRY = 'inquiry',
  LIST = 'list',
  QUESTION = 'question',
  REQUEST = 'request',
}

export function canRequest(): boolean {
  return isOwnerProfile(currentProfile());
}

export function listAddressOf(value: string): string {
  const { kinds, tab } = listPlace(value);
  return questionsAddress(tab, kinds);
}

export function placeOf(value: string, journal: Journal | null): QuestionPlace {
  const inquiry = journal?.inquiries.find(({ id }) => id === value);
  if (inquiry != null) {
    return { inquiry, kind: PlaceKind.INQUIRY };
  }
  const question = questionFor(value);
  if (question != null) {
    return { kind: PlaceKind.QUESTION, question };
  }
  return value === REQUEST_VALUE && canRequest() ? { kind: PlaceKind.REQUEST } : listPlace(value);
}

function listPlace(value: string): ListPlace {
  return {
    kind: PlaceKind.LIST,
    kinds: kindsFrom(value),
    tab: (isGuest() ? null : questionTabFrom(value)) ?? QuestionTab.OPEN,
  };
}

type AskedPlace = { kind: PlaceKind.QUESTION; question: Question };

type InquiryPlace = { inquiry: Inquiry; kind: PlaceKind.INQUIRY };

export type ListPlace = { kind: PlaceKind.LIST; kinds: QuestionKinds; tab: QuestionTab };

export type QuestionPlace = AskedPlace | InquiryPlace | ListPlace | RequestPlace;

type RequestPlace = { kind: PlaceKind.REQUEST };
