export enum RecollectionKind {
  BIRTH = 'birth',
  BIRTHDAY = 'birthday',
  BIRTHPLACE = 'birthplace',
  DEATH = 'death',
  PARENTS = 'parents',
  WEDDING = 'wedding',
  WEDDING_PLACE = 'wedding-place',
}

export enum AnswerShape {
  CITY = 'city',
  DAY = 'day',
  PARENTS = 'parents',
  YEAR = 'year',
}

const shapes = {
  [RecollectionKind.BIRTH]: AnswerShape.YEAR,
  [RecollectionKind.BIRTHDAY]: AnswerShape.DAY,
  [RecollectionKind.BIRTHPLACE]: AnswerShape.CITY,
  [RecollectionKind.DEATH]: AnswerShape.YEAR,
  [RecollectionKind.PARENTS]: AnswerShape.PARENTS,
  [RecollectionKind.WEDDING]: AnswerShape.YEAR,
  [RecollectionKind.WEDDING_PLACE]: AnswerShape.CITY,
} satisfies Record<RecollectionKind, AnswerShape>;
export const recollectionKinds = [
  RecollectionKind.PARENTS,
  RecollectionKind.WEDDING,
  RecollectionKind.WEDDING_PLACE,
  RecollectionKind.BIRTHDAY,
  RecollectionKind.BIRTHPLACE,
  RecollectionKind.BIRTH,
  RecollectionKind.DEATH,
];

export function answerShapeOf(kind: RecollectionKind): AnswerShape {
  return shapes[kind];
}

export function recollectionKindOf(id: string): RecollectionKind | null {
  const [start] = id.split(':');
  return recollectionKinds.find((kind) => kind === start) ?? null;
}
