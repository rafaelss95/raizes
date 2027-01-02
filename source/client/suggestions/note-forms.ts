import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { answer, discardHypothesis, reply } from '#source/client/suggestions/review-flow';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { SuggestionStatus } from '#source/infrastructure/wire-format';

export enum NoteNeed {
  OPTIONAL = 'optional',
  REQUIRED = 'required',
}

export const replyForm: NoteForm = {
  button: suggestionsTexts.reply,
  example: suggestionsTexts.replyExample,
  hint: '',
  label: suggestionsTexts.replyNote,
  need: NoteNeed.REQUIRED,
  send: reply,
};
export const discardForm: NoteForm = {
  button: suggestionsTexts.confirmApproval,
  example: suggestionsTexts.approveExample,
  hint: treeChangesTexts.hypothesisHint,
  label: suggestionsTexts.approveNote,
  need: NoteNeed.OPTIONAL,
  send: discardHypothesis,
};
export const questionForm: NoteForm = {
  button: suggestionsTexts.confirmQuestion,
  example: suggestionsTexts.askExample,
  hint: suggestionsTexts.askHint,
  label: suggestionsTexts.askNote,
  need: NoteNeed.REQUIRED,
  send: (suggestion, text) => answer(suggestion, SuggestionStatus.WAITING, text),
};
export const refusalForm: NoteForm = {
  button: suggestionsTexts.confirmRefusal,
  example: suggestionsTexts.refuseExample,
  hint: suggestionsTexts.refuseHint,
  label: suggestionsTexts.refuseNote,
  need: NoteNeed.OPTIONAL,
  send: (suggestion, text) => answer(suggestion, SuggestionStatus.REFUSED, text),
};

export type NoteForm = {
  button: string;
  example: string;
  hint: string;
  label: string;
  need: NoteNeed;
  send: (suggestion: FamilySuggestion, text: string) => Promise<string | null>;
};
