import { copyText } from '#source/client/controls/clipboard';
import { questionsTexts } from '#source/client/texts/questions-texts';

export async function copyPrompt(text: string, shownAt: Element | null): Promise<void> {
  const isCopied = await copyText(text, questionsTexts);
  if (!isCopied && shownAt != null) {
    getSelection()?.selectAllChildren(shownAt);
  }
}
