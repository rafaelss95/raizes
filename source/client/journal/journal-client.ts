import type { Inquiry, InquiryStep, Search } from '#source/client/family/family-types';
import { callApi, listAt, textAt } from '#source/client/app/api-client';
import { InquiryStepKind } from '#source/client/family/family-types';
import { searchesAt } from '#source/client/journal/stored-search';
import { RESEARCH_JOURNAL_PATH } from '#source/infrastructure/wire-format';

const stepKinds = new Map<string, InquiryStepKind>(
  Object.values(InquiryStepKind).map((kind) => [kind, kind]),
);

export async function loadJournal(): Promise<Journal> {
  const { body, failure } = await callApi(RESEARCH_JOURNAL_PATH);
  return {
    failure,
    inquiries: listAt(body, 'inquiries').map((entry) => inquiryFrom(entry)),
    searches: searchesAt(body),
  };
}

function inquiryFrom(entry: unknown): Inquiry {
  return {
    contacts: listAt(entry, 'contacts').map((contact) => ({
      email: textAt(contact, 'email'),
      name: textAt(contact, 'name'),
    })),
    cost: textAt(entry, 'cost'),
    id: textAt(entry, 'id'),
    institution: textAt(entry, 'institution'),
    nextStep: textAt(entry, 'nextStep'),
    personIds: listAt(entry, 'personIds').map(String),
    steps: listAt(entry, 'steps').flatMap((step) => stepFrom(step) ?? []),
    topic: textAt(entry, 'topic'),
  };
}

function stepFrom(entry: unknown): InquiryStep | null {
  const kind = stepKinds.get(textAt(entry, 'kind'));
  return kind == null ? null : { date: textAt(entry, 'date'), kind, text: textAt(entry, 'text') };
}

export type Journal = {
  failure: string | null;
  inquiries: ReadonlyArray<Inquiry>;
  searches: ReadonlyArray<Search>;
};
