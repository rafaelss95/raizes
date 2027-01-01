import type { Journal } from '#source/client/journal/journal-client';
import type { Question } from '#source/client/questions/questions';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { inquiryListHtml } from '#source/client/journal/inquiry-markup';
import { isPending } from '#source/client/journal/inquiry-status';
import { journalHtml } from '#source/client/journal/journal-markup';
import {
  questionsMessageHtml,
  QuestionTab,
  waitingListHtml,
} from '#source/client/questions/questions-markup';
import { journalTexts } from '#source/client/texts/journal-texts';

export function journalTabHtml({ failure, journal, questions, tab }: JournalTab): string {
  if (journal == null) {
    return emptyListHtml({
      drawing: EmptyDrawing.LETTER,
      hint: journalTexts.loadingHint,
      title: journalTexts.loading,
    });
  }
  const now = new Date();
  switch (tab) {
    case QuestionTab.INQUIRIES: {
      const refusal = journal.failure ?? failure;
      return refusal == null
        ? `${waitingListHtml(questions)}${inquiryListHtml(journal.inquiries, now)}`
        : questionsMessageHtml(refusal, true);
    }
    case QuestionTab.JOURNAL:
      return journal.failure == null
        ? journalHtml(journal, now)
        : questionsMessageHtml(journal.failure, true);
  }
}

export function pendingCount(journal: Journal | null): number {
  return (journal?.inquiries ?? []).filter((inquiry) => isPending(inquiry)).length;
}

type JournalTab = {
  failure: string | null;
  journal: Journal | null;
  questions: ReadonlyArray<Question>;
  tab: QuestionTab.INQUIRIES | QuestionTab.JOURNAL;
};
