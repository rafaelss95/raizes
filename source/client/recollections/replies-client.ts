import type { RecollectionReply } from '#source/infrastructure/wire-format';
import { callApi, jsonOptions, listAt, textAt } from '#source/client/app/api-client';
import { RECOLLECTIONS_PATH, recollectionReplyOrNull } from '#source/infrastructure/wire-format';

export async function loadReplies(): Promise<LoadedReplies> {
  const { body, failure } = await callApi(RECOLLECTIONS_PATH);
  return {
    failure,
    replies: {
      closedIds: listAt(body, 'closedIds').flatMap((id) => (typeof id === 'string' ? [id] : [])),
      given: listAt(body, 'replies').flatMap((entry) => {
        const kind = recollectionReplyOrNull(textAt(entry, 'reply'));
        return kind == null ? [] : [{ createdAt: textAt(entry, 'createdAt'), kind }];
      }),
    },
  };
}

export async function sendReply(
  id: string,
  reply: RecollectionReply.LATER | RecollectionReply.UNKNOWN,
): Promise<string | null> {
  const { failure } = await callApi(RECOLLECTIONS_PATH, jsonOptions('POST', { id, reply }));
  return failure;
}

export type GivenReply = { createdAt: string; kind: RecollectionReply };

type LoadedReplies = { failure: string | null; replies: Replies };

export type Replies = { closedIds: ReadonlyArray<string>; given: ReadonlyArray<GivenReply> };
