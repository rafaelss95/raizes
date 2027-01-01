import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { closestElement, isInside } from '#source/client/controls/elements';
import { helpTooltipPlacement } from '#source/client/controls/tooltip-placement';
import { glossaryEntry } from '#source/client/glossary/glossary-entries';
import { glossaryNoteHtml, withGlossaryMarks } from '#source/client/glossary/glossary-markup';

const MARKED_WORD_SELECTOR = '[data-glossary-word]';
const pressKeys = new Set([' ', 'Enter']);

export function startWordNotes(): void {
  const element = document.createElement('div');
  element.className = 'glossary-note';
  element.dataset.part = 'glossary-note';
  element.dataset.scrollArea = '';
  element.hidden = true;
  element.tabIndex = -1;
  element.setAttribute('role', 'dialog');
  document.body.append(element);
  const note: WordNote = { element, word: null };
  registerPageActions({ markGlossary });
  listenToWords(note);
  listenToLeaving(note);
  element.addEventListener('click', (event) => {
    const wordId = closestElement(event, '[data-open-glossary]')?.dataset.openGlossary;
    if (wordId != null) {
      hideNote(note);
      pageAction('openGlossary')(wordId);
    }
  });
}

function hideNote(note: WordNote): void {
  Object.assign(note.element, { hidden: true });
  Object.assign(note, { word: null });
}

function listenToLeaving(note: WordNote): void {
  const { element } = note;
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!isInside(element, event) && closestElement(event, MARKED_WORD_SELECTOR) == null) {
        hideNote(note);
      }
    },
    true,
  );
  addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && note.word != null) {
        const { word } = note;
        event.stopImmediatePropagation();
        hideNote(note);
        word.focus({ preventScroll: true });
      }
    },
    true,
  );
  const follow = (): void => {
    placeNote(note);
  };
  addEventListener('resize', follow);
  addEventListener('scroll', follow, true);
}

function listenToWords(note: WordNote): void {
  const press = (event: Event): void => {
    const word = closestElement(event, MARKED_WORD_SELECTOR);
    if (word == null) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (word === note.word) {
      hideNote(note);
    } else {
      showNote(note, word);
    }
  };
  document.addEventListener('click', press, true);
  document.addEventListener(
    'keydown',
    (event) => {
      if (pressKeys.has(event.key)) {
        press(event);
      }
    },
    true,
  );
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

function placeNote(note: WordNote): void {
  const { element, word } = note;
  if (word == null) {
    return;
  }
  const button = word.getBoundingClientRect();
  if (!word.isConnected || button.bottom < 0 || button.top > innerHeight) {
    hideNote(note);
    return;
  }
  element.style.maxHeight = '';
  const { left, maximumHeight, top } = helpTooltipPlacement({
    button,
    screen: { height: innerHeight, width: innerWidth },
    tooltip: element.getBoundingClientRect(),
  });
  Object.assign(element.style, { left: `${String(left)}px`, top: `${String(top)}px` });
  if (maximumHeight != null) {
    element.style.maxHeight = `${String(maximumHeight)}px`;
  }
}

function showNote(note: WordNote, word: HTMLElement): void {
  const entry = glossaryEntry(word.dataset.glossaryWord ?? '');
  if (entry == null) {
    return;
  }
  const { element } = note;
  Object.assign(note, { word });
  element.innerHTML = glossaryNoteHtml(entry);
  element.setAttribute('aria-label', entry.word);
  element.hidden = false;
  placeNote(note);
  element.focus({ preventScroll: true });
}

type WordNote = { element: HTMLElement; word: HTMLElement | null };
