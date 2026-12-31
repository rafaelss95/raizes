import type { FamilyDocument } from '#source/client/family/family-types';

const LABEL_SEPARATOR = ', ';

export function documentLabel({ title, year }: FamilyDocument): string {
  return year.length === 0 || title.includes(year) ? title : [title, year].join(LABEL_SEPARATOR);
}
