import { registerPageActions } from '#source/client/app/page-actions';
import { toggleHelpNote } from '#source/client/controls/help-note';
import { levelsHtml } from '#source/client/levels/levels-markup';
import { levelTexts } from '#source/client/texts/level-texts';

export function startLevelNote(): void {
  registerPageActions({ explainLevels });
}

function explainLevels(button: HTMLElement): void {
  toggleHelpNote(button, {
    html: levelsHtml(button.dataset.subject ?? ''),
    label: levelTexts.title,
  });
}
