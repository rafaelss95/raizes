const SPOUSE_PATTERN = /^(?:ex-)?cônjuge$/u;
const ARTICLES = [' da ', ' do '];
const ARTICLE_LENGTH = ' da'.length;
export const kinshipDialogCopy = {
  change: 'Trocar',
  choosePerson: 'Escolher pessoa',
  copied: 'Texto copiado.',
  copyFailure: 'Não foi possível copiar neste dispositivo.',
  copyText: 'Copiar texto',
  nobodyFound: 'Nenhuma pessoa encontrada.',
  search: 'Buscar pessoa',
  unknownPerson: '?',
  you: 'Você',
};

export function kinshipSentenceText({
  hasUnionEnded,
  isSubjectFemale,
  kinship,
  marriedWord,
  otherName,
  subjectName,
}: KinshipSentence): string {
  const subject = subjectName ?? kinshipDialogCopy.you;
  const label = `${kinship.charAt(0).toLowerCase()}${kinship.slice(1)}`;
  if (SPOUSE_PATTERN.test(label)) {
    return `${subject} ${hasUnionEnded ? 'foi' : 'é'} ${marriedWord} com ${otherName ?? 'você'}`;
  }
  if (otherName != null) {
    return `${subject} é ${label} de ${otherName}`;
  }
  const cut = Math.max(...ARTICLES.map((article) => label.lastIndexOf(article)));
  if (cut === -1) {
    return `${subject} é ${isSubjectFemale ? 'sua' : 'seu'} ${label}`;
  }
  const beginning = label.slice(0, cut + ARTICLE_LENGTH);
  const possessive = beginning.endsWith('a') ? 'sua' : 'seu';
  return `${subject} é ${beginning} ${possessive} ${label.slice(beginning.length + 1)}`;
}

export function kinshipCopyText(sentence: string, steps: ReadonlyArray<string>): string {
  return `${sentence}.\nCaminho: ${steps.join(' > ')}`;
}

export function coupleText(first: string, second: string): string {
  return `${first} e ${second}`;
}

export const marriedWords = { feminine: 'casada', masculine: 'casado', neutral: 'casado(a)' };

type KinshipSentence = {
  hasUnionEnded: boolean;
  isSubjectFemale: boolean;
  kinship: string;
  marriedWord: string;
  otherName: string | null;
  subjectName: string | null;
};
