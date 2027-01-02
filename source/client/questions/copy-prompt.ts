import type { Question } from '#source/client/questions/questions';
import { copyText } from '#source/client/controls/clipboard';
import { elementOf } from '#source/client/page/dom';
import { agentPrompt } from '#source/client/questions/agent-prompt';
import { questionsTexts } from '#source/client/texts/questions-texts';

export async function copyPrompt(question: Question): Promise<void> {
  const isCopied = await copyText(agentPrompt(question), questionsTexts);
  if (!isCopied) {
    getSelection()?.selectAllChildren(elementOf('agent-prompt', HTMLElement));
  }
}
