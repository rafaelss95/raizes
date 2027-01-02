import { showWindow, WindowName } from '#source/client/app/open-windows';
import { registerPageActions } from '#source/client/app/page-actions';
import { GlossaryScreen } from '#source/client/features/glossary/glossary-screen';
import { glossaryEntry } from '#source/client/glossary/glossary-entries';
import { startOpening } from '#source/client/glossary/glossary-opening';
import { registerScreen } from '#source/client/windows/register-screen';

export function startGlossary(): void {
  registerPageActions({ openGlossary: (wordId = '') => showWindow(WindowName.GLOSSARY, wordId) });
  registerScreen({
    name: WindowName.GLOSSARY,
    screen: GlossaryScreen,
    shownValue: (wordId) => {
      startOpening();
      return glossaryEntry(wordId)?.id ?? '';
    },
  });
}
