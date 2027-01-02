import type { Question } from '#source/client/questions/questions';
import type { ReviewRole } from '#source/client/questions/review-role';
import { canEditPeople } from '#source/client/access/edit-right';
import { questionPeople } from '#source/client/questions/question-row';
import { isReviewerRole } from '#source/client/questions/review-role';

export function canReviewQuestion(question: Question, role: ReviewRole): boolean {
  return isReviewerRole(role) && canEditPeople(questionPeople(question));
}
