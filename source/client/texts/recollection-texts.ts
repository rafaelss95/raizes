import { RecollectionKind } from '#source/client/recollections/recollection-kind';

const FEMALE_START = 'sua ';
const MALE_START = 'seu ';
const nameList = new Intl.ListFormat('pt-BR');
export const recollectionPatterns = {
  toldParent: /^(?<label>Mãe|Pai): (?<name>.+)$/u,
  undeclaredParent: /incógnit|não declarad|não consta|expost[ao]|pai desconhecido/iu,
};
export const recollectionTexts = {
  another: 'Outra pergunta',
  answer: 'Responder',
  cityExample: 'Nome da cidade',
  cityLabel: 'Foi em outra cidade? Escreva aqui.',
  cityLabelAlone: 'Escreva a cidade',
  close: 'Fechar',
  dateExample: (year: number): string => `Ex.: ${String(year)}, ou só o que você lembra`,
  dateLabel: 'Sabe o ano ou a data? Escreva aqui.',
  dateLabelAlone: 'Escreva o ano ou a data',
  dayHint: 'O ano pode ficar em branco.',
  emptyAnswer: 'Escreva o que você lembra ou toque em "Não sei".',
  emptyHint: 'Quando faltar algo que você possa saber, a pergunta aparece aqui.',
  emptyTitle: 'Nenhuma pergunta para você agora',
  father: 'Pai',
  later: 'Agora não',
  laterDone: 'Tudo bem, fica para outro dia.',
  loading: 'Buscando uma pergunta para você…',
  mother: 'Mãe',
  parentHint: 'Pode escrever só um dos dois, ou só o primeiro nome.',
  send: 'Enviar resposta',
  sending: 'Enviando…',
  thanks: (name: string): string => `Obrigado, ${name}!`,
  thanksForToday: 'Por hoje é só. Se quiser, volte outro dia.',
  thanksHint: (reviewer: string): string => `${reviewer} confere e depois entra na árvore.`,
  title: 'Você lembra?',
  unknown: 'Não sei',
  unknownDone: 'Tudo bem!',
  unknownHint: 'Não vou perguntar isso de novo.',
  yourAnswer: 'Você respondeu',
};
const coupleWords = ['pais', 'avós', 'bisavós'];
const questions = {
  [RecollectionKind.BIRTH]: (who: string): string => `Em que ano ${who} nasceu?`,
  [RecollectionKind.BIRTHDAY]: (who: string): string => `Que dia ${who} faz aniversário?`,
  [RecollectionKind.BIRTHPLACE]: (who: string): string => `Em que cidade ${who} nasceu?`,
  [RecollectionKind.DEATH]: (who: string): string => `Você lembra em que ano ${who} faleceu?`,
  [RecollectionKind.PARENTS]: (who: string): string => `Como se chamavam os pais ${ofText(who)}?`,
  [RecollectionKind.WEDDING]: (who: string): string => `Em que ano ${who}?`,
  [RecollectionKind.WEDDING_PLACE]: (who: string): string => `Em que cidade ${who}?`,
} satisfies Record<RecollectionKind, (who: string) => string>;
const subjects = {
  [RecollectionKind.BIRTH]: (names: string): string => `Ano em que ${names} nasceu`,
  [RecollectionKind.BIRTHDAY]: (names: string): string => `Aniversário de ${names}`,
  [RecollectionKind.BIRTHPLACE]: (names: string): string => `Cidade onde ${names} nasceu`,
  [RecollectionKind.DEATH]: (names: string): string => `Ano em que ${names} faleceu`,
  [RecollectionKind.PARENTS]: (names: string): string => `Pais de ${names}`,
  [RecollectionKind.WEDDING]: (names: string): string => `Ano do casamento de ${names}`,
  [RecollectionKind.WEDDING_PLACE]: (names: string): string => `Cidade do casamento de ${names}`,
} satisfies Record<RecollectionKind, (names: string) => string>;

export function coupleText(names: ReadonlyArray<string>, ancestorDepth: number | null): string {
  const listed = nameList.format(names);
  const words = ancestorDepth == null ? null : coupleWords[ancestorDepth - 1];
  return words == null ? `${listed} se casaram` : `seus ${words}, ${listed}, se casaram`;
}

export function decadeText(year: number): string {
  return `Década de ${String(year)}`;
}

export function decadeLabel(year: number): string {
  return `Anos ${String(year)}`;
}

export function ownWeddingText(partnerName: string): string {
  return `você e ${partnerName} se casaram`;
}

export function parentAnswerText(label: string, name: string): string {
  return `${label}: ${name}`;
}

export function questionText(kind: RecollectionKind, who: string): string {
  return questions[kind](who);
}

export function relativeText(label: string, isFemale: boolean, name: string): string {
  return `${isFemale ? FEMALE_START : MALE_START}${label.toLowerCase()} ${name}`;
}

export function subjectText(kind: RecollectionKind, names: ReadonlyArray<string>): string {
  return subjects[kind](nameList.format(names));
}

export const VIEWER_TEXT = 'você';

function ofText(who: string): string {
  if (who.startsWith(FEMALE_START)) {
    return `da ${who}`;
  }
  return who.startsWith(MALE_START) ? `do ${who}` : `de ${who}`;
}
