import '#source/client/styles/journal.css';
import '#source/client/styles/request.css';
import { WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { QuestionsScreen } from '#source/client/features/questions/questions-screen';
import { forgetQuestions, openQuestions } from '#source/client/questions/questions-flow';
import { registerScreen } from '#source/client/windows/register-screen';

export function startQuestions(): void {
  forgetQuestions();
  registerPageActions({ openQuestions });
  registerScreen({ name: WindowName.QUESTIONS, screen: QuestionsScreen });
}
