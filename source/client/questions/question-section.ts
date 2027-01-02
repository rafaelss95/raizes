export enum QuestionSection {
  FACTS = 'facts',
  HYPOTHESES = 'hypotheses',
  PARENTAGE = 'parentage',
  PARENTS = 'parents',
  RELATIVES = 'relatives',
  UNKNOWN = 'unknown',
}

export const questionSections = [
  QuestionSection.PARENTS,
  QuestionSection.PARENTAGE,
  QuestionSection.FACTS,
  QuestionSection.RELATIVES,
  QuestionSection.HYPOTHESES,
  QuestionSection.UNKNOWN,
];
