import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement } from '#source/client/controls/elements';
import { hideHelpNote, toggleHelpNote } from '#source/client/controls/help-note';
import { levelsHtml } from '#source/client/levels/levels-markup';
import { levelTexts } from '#source/client/texts/level-texts';

export function startLevelNote(): void {
  registerPageActions({ explainLevels });
  document.addEventListener('click', (event) => {
    if (closestElement(event, '[data-level-changes]') != null) {
      hideHelpNote();
      pageAction('openLevelChanges')();
    }
  });
}

function explainLevels(button: HTMLElement): void {
  toggleHelpNote(button, {
    html: levelsHtml(button.dataset.subject ?? ''),
    label: levelTexts.title,
  });
}
