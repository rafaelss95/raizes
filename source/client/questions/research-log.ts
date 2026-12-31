import type { Search } from '#source/client/family/family-types';
import { callApi, jsonOptions, listAt, textAt } from '#source/client/app/api-client';
import { SearchOutcome } from '#source/client/family/family-types';
import { isRecord, valueAt } from '#source/infrastructure/json-values';
import {
  RequestState,
  requestStateOrNull,
  RESEARCH_REQUESTS_PATH,
} from '#source/infrastructure/wire-format';

const outcomes = new Map<string, SearchOutcome>(
  Object.values(SearchOutcome).map((outcome) => [outcome, outcome]),
);

export async function loadResearchLog(): Promise<ResearchAnswer> {
  const { body, failure } = await callApi(RESEARCH_REQUESTS_PATH);
  return {
    failure,
    log: {
      requests: requestsIn(body),
      searches: listAt(body, 'searches').flatMap((entry) => searchFrom(entry)),
    },
  };
}

export async function markRequests(
  questionIds: ReadonlyArray<string>,
  state: RequestState,
): Promise<MarkAnswer> {
  const { body, failure } = await callApi(
    RESEARCH_REQUESTS_PATH,
    jsonOptions('POST', { questionIds, state }),
  );
  return { failure, requests: requestsIn(body) };
}

function requestsIn(body: unknown): ResearchLog['requests'] {
  const written = valueAt(body, 'requests');
  return new Map(
    Object.entries(isRecord(written) ? written : {}).map(([id, entry]) => [
      id,
      {
        changedAt: textAt(entry, 'changedAt'),
        state: requestStateOrNull(textAt(entry, 'state')) ?? RequestState.REOPENED,
      },
    ]),
  );
}

function searchFrom(entry: unknown): ReadonlyArray<Search> {
  const outcome = outcomes.get(textAt(entry, 'outcome'));
  const address = textAt(entry, 'address');
  return outcome == null
    ? []
    : [
        {
          createdAt: textAt(entry, 'createdAt'),
          outcome,
          personIds: listAt(entry, 'personIds').map(String),
          text: textAt(entry, 'text'),
          ...(address.length > 0 && { address }),
        },
      ];
}

type MarkAnswer = { failure: string | null; requests: ResearchLog['requests'] };

type RequestMark = { changedAt: string; state: RequestState };

type ResearchAnswer = { failure: string | null; log: ResearchLog };

export type ResearchLog = {
  requests: ReadonlyMap<string, RequestMark>;
  searches: ReadonlyArray<Search>;
};
