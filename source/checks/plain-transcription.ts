const PERSON_PATTERN = /\[([^|\]]+)\|\w+\]/gu;
const SEPARATOR_PATTERN = /[^\p{L}\p{N}]+/gu;

export function plainText(text: string): string {
  return text.replaceAll(PERSON_PATTERN, '$1').replaceAll(SEPARATOR_PATTERN, '').toLowerCase();
}
