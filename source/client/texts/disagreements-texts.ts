const AGE_LINE_PATTERN = /\b(?:ann?os?|dias?|i?edade|idade|me[sz](?:es)?)\b/iu;
const AGE_WORD_FIRST_PATTERN = /^\W*ann?os?\b/iu;
const BIRTHPLACE_LINE_PATTERN = /natura[el]|nascid/iu;
const PLURAL_YEAR_PATTERN = /(?<=^1 ano)s$/u;
const kindTexts = {
  birth: { of: 'Nascimento de', title: 'Data de nascimento' },
  birthplace: { of: 'Lugar de nascimento de', title: 'Lugar de nascimento' },
  death: { of: 'Morte de', title: 'Data da morte' },
};
export const disagreementTexts = {
  ageIn: (age: string, date: string): string =>
    `${age.replace(PLURAL_YEAR_PATTERN, '')} em ${date}`,
  goesOnWithYears: (line: string): boolean => AGE_WORD_FIRST_PATTERN.test(line),
  heading: 'Papéis que discordam',
  isAboutAge: (line: string): boolean => AGE_LINE_PATTERN.test(line),
  isAboutBirthplace: (line: string): boolean => BIRTHPLACE_LINE_PATTERN.test(line),
  kinds: kindTexts,
  open: (title: string): string => `${title}: comparar os papéis`,
};
