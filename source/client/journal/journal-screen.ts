import type { Inquiry } from '#source/client/family/family-types';
import type { Journal } from '#source/client/journal/journal-client';
import type { Question } from '#source/client/questions/questions';
import { loadJournal } from '#source/client/journal/journal-client';
import { attemptsHtml } from '#source/client/journal/journal-markup';
import { elementOf } from '#source/client/page/dom';

const screen: JournalScreen = { journal: null };

export function forgetJournal(): void {
  screen.journal = null;
}

export function inquiryFor(id: string): Inquiry | null {
  return screen.journal?.inquiries.find((inquiry) => inquiry.id === id) ?? null;
}

export async function loadJournalOnce(): Promise<void> {
  if (screen.journal == null || screen.journal.failure != null) {
    screen.journal = await loadJournal();
  }
}

export function loadedJournal(): Journal | null {
  return screen.journal;
}

export function showAttempts(question: Question): void {
  const { journal } = screen;
  elementOf('question-attempts', HTMLElement).innerHTML =
    journal == null ? '' : attemptsHtml(journal, questionPeople(question), new Date());
}

export function questionPeople({ hypotheses, personId }: Question): ReadonlyArray<string> {
  return personId == null ? hypotheses.flatMap(({ personIds = [] }) => personIds) : [personId];
}

type JournalScreen = { journal: Journal | null };
