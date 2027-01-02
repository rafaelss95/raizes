import { showWindow, WindowName } from '#source/client/app/open-windows';

const returned: ReturnedHypothesis = { id: null };

export function returnToQuestion(questionId: string, hypothesisId: string | null): void {
  returned.id = hypothesisId;
  showWindow(WindowName.QUESTIONS, questionId);
}

export function takeReturnedHypothesis(): string | null {
  const { id } = returned;
  returned.id = null;
  return id;
}

type ReturnedHypothesis = { id: string | null };
