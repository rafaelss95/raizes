const SPOUSE_PATTERN = /^(?:ex-)?(?:cônjuge|esposa|marido)$/u;
const articles = [' da ', ' do '];
const ARTICLE_LENGTH = ' da'.length;
export const kinshipDialogCopy = {
  change: 'Trocar',
  choosePerson: 'Escolher pessoa',
  copied: 'Texto copiado.',
  copyFailure: 'Não foi possível copiar neste dispositivo.',
  copyText: 'Copiar texto',
  dashedLine: 'Linha tracejada: provável',
  nobodyFound: 'Nenhuma pessoa encontrada.',
  ofBoth: (kinship: string): string => `${kinship} dos dois`,
  ofPerson: (kinship: string, name: string): string => `${kinship} de ${name}`,
  ofViewer: (kinship: string, isFemale: boolean): string =>
    `${isFemale ? 'sua' : 'seu'} ${kinship}`,
  pathTitle: 'Como os dois se ligam',
  search: 'Buscar pessoa',
  sharedDocuments: 'Documentos que citam os dois',
  unknownPerson: '?',
  weakCount: (weakCount: number, count: number): string =>
    `Falta provar ${weakCount} de ${count} elos:`,
  withoutDocument: 'Nenhum documento do Acervo cita os dois.',
  you: 'Você',
};

export function kinshipSentenceText({
  hasUnionEnded,
  isSubjectFemale,
  kinship: label,
  marriedWord,
  otherName,
  subjectName,
}: KinshipSentence): string {
  const subject = subjectName ?? kinshipDialogCopy.you;
  if (SPOUSE_PATTERN.test(label)) {
    return `${subject} ${hasUnionEnded ? 'foi' : 'é'} ${marriedWord} com ${otherName ?? 'você'}`;
  }
  if (otherName != null) {
    return `${subject} é ${label} de ${otherName}`;
  }
  const cut = Math.max(...articles.map((article) => label.lastIndexOf(article)));
  if (cut === -1) {
    return `${subject} é ${isSubjectFemale ? 'sua' : 'seu'} ${label}`;
  }
  const beginning = label.slice(0, cut + ARTICLE_LENGTH);
  const possessive = beginning.endsWith('a') ? 'sua' : 'seu';
  return `${subject} é ${beginning} ${possessive} ${label.slice(beginning.length + 1)}`;
}

export function cousinExplanationText(explanation: CousinExplanation): string {
  const { cousin, cousinOfOther, isSubjectViewer, otherName } = explanation;
  const start = isSubjectViewer ? 'Você é' : 'É';
  const targetName = cousinOfOther == null ? otherName : cousinOfOther.name;
  const word = cousinWordText(explanation.word, targetName);
  const ending = cousinOfOther == null ? '' : elderText(cousinOfOther, otherName);
  if (cousin == null) {
    return `${start} ${word}${ending}`;
  }
  const { isFemale, kinship, name } = cousin;
  return name == null
    ? `${start} ${isFemale ? 'sua' : 'seu'} ${kinship}, e você é ${word}${ending}`
    : `${start} ${kinship} de ${name}, ${word}${ending}`;
}

export function kinshipCopyText(sentence: string, steps: ReadonlyArray<string>): string {
  return `${sentence}.\nCaminho: ${steps.join(' > ')}`;
}

export function coupleText(first: string, second: string): string {
  return `${first} e ${second}`;
}

export const marriedWords = { feminine: 'casada', masculine: 'casado', unknownSex: 'casado(a)' };

function cousinWordText({ isFemale, text }: CousinWord, name: string | null): string {
  if (name != null) {
    return `${text} de ${name}`;
  }
  return `${isFemale ? 'sua' : 'seu'} ${text}`;
}

function elderText({ isFemale, kinship, name }: CousinPerson, otherName: string | null): string {
  if (name == null) {
    return `, e você é ${kinship} de ${otherName ?? ''}`;
  }
  return otherName == null
    ? `, ${isFemale ? 'sua' : 'seu'} ${kinship}`
    : `, ${kinship} de ${otherName}`;
}

type CousinExplanation = {
  cousin: CousinPerson | null;
  cousinOfOther: CousinPerson | null;
  isSubjectViewer: boolean;
  otherName: string | null;
  word: CousinWord;
};

type CousinPerson = { isFemale: boolean; kinship: string; name: string | null };

type CousinWord = { isFemale: boolean; text: string };

type KinshipSentence = {
  hasUnionEnded: boolean;
  isSubjectFemale: boolean;
  kinship: string;
  marriedWord: string;
  otherName: string | null;
  subjectName: string | null;
};
