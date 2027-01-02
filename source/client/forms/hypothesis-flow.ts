import type { Hypothesis } from '#source/client/family/family-types';
import { closeWindow, showWindow, WindowName } from '#source/client/app/open-windows';
import { Store } from '#source/client/app/store';
import { showToast } from '#source/client/controls/messages';
import { family } from '#source/client/family/family-store';
import { postSuggestion, sentAs } from '#source/client/forms/submission';
import { returnToQuestion } from '#source/client/questions/returned-hypothesis';
import { hypothesisCopy } from '#source/client/texts/forms-texts';
import { SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

export const hypothesisStore = new Store(0);
const addressOrigin = { hypothesisId: null, questionId: null } as const;
const origin: ReviewOrigin = { ...addressOrigin };
const requestedOrigin: ReviewOrigin = { ...addressOrigin };

export function beginReview(id: string): string {
  hypothesisStore.change(hypothesisStore.current() + 1);
  closeWindow(WindowName.QUESTIONS);
  Object.assign(origin, requestedOrigin.hypothesisId === id ? requestedOrigin : addressOrigin);
  Object.assign(requestedOrigin, addressOrigin);
  return id;
}

export function comeBack(): void {
  const { hypothesisId, questionId } = origin;
  Object.assign(origin, addressOrigin);
  if (questionId != null) {
    returnToQuestion(questionId, hypothesisId);
  }
}

export function findHypothesis(id: string): Hypothesis | null {
  return family().hypotheses.find((hypothesis) => hypothesis.id === id) ?? null;
}

export function openHypothesisReview(id: string, questionId: string | null = null): void {
  Object.assign(requestedOrigin, { hypothesisId: id, questionId });
  showWindow(WindowName.HYPOTHESIS, id);
}

export async function sendReview(review: WrittenReview): Promise<string | null> {
  const { action, author, hypothesis, message } = review;
  const failure = await sentAs(author, () =>
    postSuggestion({
      [wireFields.action]: action,
      [wireFields.author]: author,
      [wireFields.hypothesisId]: hypothesis.id,
      [wireFields.hypothesisTitle]: hypothesis.title,
      [wireFields.kind]: SuggestionKind.HYPOTHESIS,
      [wireFields.message]: message,
    }),
  );
  if (failure == null) {
    showToast(hypothesisCopy.sent);
  }
  return failure;
}

type ReviewOrigin = { hypothesisId: string | null; questionId: string | null };

type WrittenReview = { action: string; author: string; hypothesis: Hypothesis; message: string };
