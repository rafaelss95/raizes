const BLOCK_TAG_PATTERN = /<\/?(?:br|dd|details|div|dl|dt|li|p|summary|ul)\b[^>]*>/gu;
const SPACES_PATTERN = /\s+/gu;
const TAG_PATTERN = /<[^>]*>/gu;

export function plainHtml(html: string): string {
  return html
    .replaceAll(BLOCK_TAG_PATTERN, ' ')
    .replaceAll(TAG_PATTERN, '')
    .replaceAll(SPACES_PATTERN, ' ')
    .trim();
}
