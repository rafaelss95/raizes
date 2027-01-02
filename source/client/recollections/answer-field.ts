export enum AnswerField {
  DAY = 'day',
  FATHER = 'father',
  MONTH = 'month',
  MOTHER = 'mother',
  TEXT = 'text',
  YEAR = 'year',
}

export function fieldName(field: AnswerField): string {
  return `recollection-${field}`;
}
