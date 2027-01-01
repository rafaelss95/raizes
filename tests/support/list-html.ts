import type { ListSection } from '#source/client/windows/growing-list';

export function listHtml(sections: ReadonlyArray<ListSection>): string {
  return sections
    .map(({ closing, opening, rows }) => `${opening}${rows.map((row) => row()).join('')}${closing}`)
    .join('');
}
