import type { Find } from '#source/client/questions/finds-client';
import type { Question } from '#source/client/questions/questions';
import { isStillWaiting, questionFor } from '#source/client/questions/questions';

export function waitingFinds(id: string, finds: ReadonlyArray<Find>): ReadonlyArray<Find> {
  return finds.filter(
    ({ createdAt, questionId }) =>
      questionFor(questionId)?.id === id && isStillWaiting(id, createdAt),
  );
}

export function waitingQuestions(finds: ReadonlyArray<Find>): ReadonlyArray<Question> {
  const waiting = new Map<string, Question>();
  for (const { createdAt, questionId } of finds) {
    const question = questionFor(questionId);
    if (question != null && isStillWaiting(question.id, createdAt)) {
      waiting.set(question.id, question);
    }
  }
  return [...waiting.values()];
}
