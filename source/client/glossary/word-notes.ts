import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement } from '#source/client/controls/elements';
import { hideHelpNote, toggleHelpNote } from '#source/client/controls/help-note';
import { glossaryEntry } from '#source/client/glossary/glossary-entries';
import { glossaryNoteHtml, withGlossaryMarks } from '#source/client/glossary/glossary-markup';

const pressKeys = new Set([' ', 'Enter']);

export function startWordNotes(): void {
  registerPageActions({ markGlossary });
  document.addEventListener('click', pressWord, true);
  document.addEventListener(
    'keydown',
    (event) => {
      if (pressKeys.has(event.key)) {
        pressWord(event);
      }
    },
    true,
  );
  document.addEventListener('click', (event) => {
    const wordId = closestElement(event, '[data-open-glossary]')?.dataset.openGlossary;
    if (wordId != null) {
      hideHelpNote();
      pageAction('openGlossary')(wordId);
    }
  });
}

function markGlossary(elements: ReadonlyArray<HTMLElement>): void {
  const marked = new Set<string>();
  for (const element of elements) {
    const html = element.innerHTML;
    const written = withGlossaryMarks(html, marked);
    if (written !== html) {
      element.innerHTML = written;
    }
  }
}

function pressWord(event: Event): void {
  const word = closestElement(event, '[data-glossary-word]');
  const entry = glossaryEntry(word?.dataset.glossaryWord ?? '');
  if (word == null || entry == null) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  toggleHelpNote(word, { html: glossaryNoteHtml(entry), label: entry.word });
}
