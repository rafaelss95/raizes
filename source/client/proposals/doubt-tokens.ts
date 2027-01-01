import { proposalTexts } from '#source/client/texts/proposal-texts';

export const DOUBT_PATTERN = /\[\?(?<id>\d{1,2})\]/gu;

export function answeredText(text: string, answers: Answers): string {
  return text.replaceAll(DOUBT_PATTERN, (_token, id: string) => answerOf(id, answers));
}

export function answerOf(id: string, answers: Answers): string {
  return answers.get(id) ?? proposalTexts.unread;
}

export function doubtIdsIn(text: string): ReadonlySet<string> {
  return new Set([...text.matchAll(DOUBT_PATTERN)].flatMap(({ groups }) => groups?.id ?? []));
}

export function withAnswers<T>(
  value: T,
  answers: Answers,
  read: (written: unknown) => T | null,
): T | null {
  const text = JSON.stringify(value).replaceAll(DOUBT_PATTERN, (_token, id: string) =>
    JSON.stringify(answerOf(id, answers)).slice(1, -1),
  );
  return read(JSON.parse(text));
}

export type Answers = ReadonlyMap<string, string>;
