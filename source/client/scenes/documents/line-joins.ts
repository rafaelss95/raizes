import type { DocumentLine } from '#source/client/family/family-types';

const HYPHENED_PATTERN = /\p{L}-$/u;
const JOINED_PATTERN = /[~-]$/u;
const MARK_PATTERN = /[~-]$/u;
const TILDE_PATTERN = /~$/u;
const WORD_REST_PATTERN = /^(?!(?:lhes?|l?[ao]s?|me|n?os|se|vos)\b)\p{Ll}/u;

export function isJoinedToNext({ text }: DocumentLine): boolean {
  return JOINED_PATTERN.test(text);
}

export function joinedText(text: string, next?: DocumentLine): string {
  const isSplitWord = HYPHENED_PATTERN.test(text) && WORD_REST_PATTERN.test(next?.text ?? '');
  return isSplitWord ? text.replace(MARK_PATTERN, '') : text.replace(TILDE_PATTERN, '');
}
