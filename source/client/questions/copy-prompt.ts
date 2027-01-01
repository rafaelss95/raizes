import type { Question } from '#source/client/questions/questions';
import { pageAction } from '#source/client/app/page-actions';
import { elementOf } from '#source/client/page/dom';
import { agentPrompt } from '#source/client/questions/agent-prompt';
import { questionsTexts } from '#source/client/texts/questions-texts';

export async function copyPrompt(question: Question): Promise<void> {
  try {
    await navigator.clipboard.writeText(agentPrompt(question));
    pageAction('showToast')(questionsTexts.copied);
  } catch {
    getSelection()?.selectAllChildren(elementOf('agent-prompt', HTMLElement));
    pageAction('showToast')(questionsTexts.copyFailed);
  }
}
