import type { Period } from '#source/client/questions/period';
import { GapKind } from '#source/client/questions/gap-kind';
import { QuestionSection } from '#source/client/questions/question-section';
import { RecordKind, RecordOffice } from '#source/client/questions/record-kinds';
import { listedText } from '#source/client/texts/joined-text';
import { windowTitles } from '#source/client/texts/window-titles';

export const questionsTexts = {
  agentTitle: 'Prompt para o agente',
  anythingElse: (name: string): string => `O que mais dá para saber de ${name}?`,
  aroundPattern: /por volta de (\d{4})/iu,
  attach: 'Escolher foto ou PDF',
  baptism: 'Batismo',
  beforePattern: /^antes de\b[^()]*?(\d{4})/iu,
  birth: 'Nascimento',
  cancel: 'Cancelar',
  children: 'Filhos',
  consulted: 'Já consultado',
  copied: 'Copiado. Agora é só colar no agente.',
  copy: 'Copiar prompt para o agente',
  copyFailed: 'Não deu para copiar. O texto está selecionado.',
  death: 'Falecimento',
  emptyQuestions: 'Nenhuma dúvida em aberto.',
  emptyQuestionsHint:
    'Quando faltar um pai, uma data ou um documento na árvore, a pergunta aparece aqui sozinha.',
  emptyWaiting: 'Nada esperando conferência.',
  emptyWaitingHint:
    'Quando você achar um registro, toque em Já achei na dúvida e ele aparece aqui.',
  everyKind: 'Todos os tipos',
  findHint: 'A árvore não muda na hora. O registro é conferido e entra na próxima publicação.',
  findMissing: 'Anexe a imagem ou escreva onde achou.',
  found: 'Já achei',
  foundMore: 'Enviar mais',
  hypotheses: 'Hipóteses',
  hypothesesHint: 'Pista ainda não está na árvore. A conferir já está, mas falta ver o documento.',
  inTree: 'Na árvore',
  inTreeDetail: 'Depois de conferido, na próxima publicação',
  kindLabel: 'Tipo de dúvida',
  known: 'O que já se sabe',
  loading: 'Carregando…',
  marriage: 'Casamento',
  missing: 'O que falta',
  noteExample: (book: number, sheet: number): string => `Ex.: livro ${book}, folha ${sheet}`,
  noteLabel: 'Link, livro e folha (opcional)',
  notes: 'Notas',
  parents: 'Pais',
  partner: 'Casamento com',
  placeStartPattern: /^(?:natural )?(?:d[aeo]|em|n[ao]) /iu,
  portugal: 'Portugal',
  retry: 'Tentar de novo',
  saved: 'Guardado',
  seeQuestions: 'Ver as dúvidas',
  send: 'Enviar',
  sending: 'Enviando…',
  sent: 'Guardado. Agora falta conferir.',
  sentTitle: 'Você enviou',
  tabOpen: 'Em aberto',
  tabWaiting: 'Aguardando conferência',
  tabsLabel: 'Situação das dúvidas',
  title: windowTitles.questions,
  waitingCheck: 'Aguardando conferência',
  where: 'Onde procurar',
  whereHint: 'Sugestão feita pelo lugar e pela época. Ainda é preciso conferir se o livro existe.',
  withoutClue: 'Ainda sem pista. Falta saber um lugar ou uma época para começar a busca.',
};
export const childWords = { feminine: 'filha', masculine: 'filho', unknownSex: 'filho ou filha' };
export const gapTexts = {
  [GapKind.BIRTH]: 'o nascimento',
  [GapKind.DEATH]: 'o falecimento',
  [GapKind.FATHER]: 'o nome do pai',
  [GapKind.MARRIAGE]: 'o casamento',
  [GapKind.MOTHER]: 'o nome da mãe',
  [GapKind.PARENTAGE]: 'a ligação com os pais',
  [GapKind.PARENTS]: 'os pais',
} satisfies Record<GapKind, string>;
export const officeTexts = {
  [RecordOffice.BOTH]: 'cartório e igreja',
  [RecordOffice.CHURCH]: 'livros da igreja',
  [RecordOffice.CIVIL]: 'cartório',
} satisfies Record<RecordOffice, string>;
export const recordReasons = {
  [RecordKind.BIRTH]: 'Costuma trazer os pais e, muitas vezes, os avós.',
  [RecordKind.CHILD_BIRTH]: 'O registro de um filho costuma citar os avós dele.',
  [RecordKind.DEATH]: 'Costuma trazer a idade, a origem e os pais.',
  [RecordKind.MARRIAGE]: 'Costuma trazer a idade, a origem e os pais dos noivos.',
} satisfies Record<RecordKind, string>;
export const sectionTexts = {
  [QuestionSection.FACTS]: 'Datas e documentos',
  [QuestionSection.HYPOTHESES]: 'Outras hipóteses',
  [QuestionSection.UNKNOWN]: 'Ainda sem pista',
  [QuestionSection.PARENTAGE]: 'Ligações a confirmar',
  [QuestionSection.PARENTS]: 'Quem eram os pais',
  [QuestionSection.RELATIVES]: 'Outros parentes',
} satisfies Record<QuestionSection, string>;
const factQuestions = {
  [GapKind.BIRTH]: (name: string): string => `Quando e onde ${name} nasceu?`,
  [GapKind.DEATH]: (name: string): string => `Quando e onde ${name} faleceu?`,
  [GapKind.FATHER]: (name: string): string => `Quem era o pai de ${name}?`,
  [GapKind.MARRIAGE]: (name: string): string => `Quando e onde foi o casamento de ${name}?`,
  [GapKind.MOTHER]: (name: string): string => `Quem era a mãe de ${name}?`,
  [GapKind.PARENTS]: (name: string): string => `Quem eram os pais de ${name}?`,
} satisfies Record<FactGap, (name: string) => string>;
const recordTitles = {
  [RecordKind.BIRTH]: 'Nascimento',
  [RecordKind.CHILD_BIRTH]: 'Nascimento',
  [RecordKind.DEATH]: 'Óbito',
  [RecordKind.MARRIAGE]: 'Casamento',
} satisfies Record<RecordKind, string>;

export function factQuestionText(kind: FactGap, name: string, isUnproven: boolean): string {
  return isUnproven
    ? `Que documento prova ${gapTexts[kind]} de ${name}?`
    : factQuestions[kind](name);
}

export function guessedPlaceText(place: string): string {
  return `${place} (lugar ligado à família)`;
}

export function hypothesisCountText(count: number): string {
  return `${String(count)} ${count === 1 ? 'hipótese' : 'hipóteses'}`;
}

export function missingText(gaps: ReadonlyArray<string>): string {
  return `Falta: ${listedText(gaps)}`;
}

export function parentageQuestionText(name: string, childWord: string, parents: string): string {
  return parents.length === 0
    ? `Que documento prova quem são os pais de ${name}?`
    : `Que documento prova que ${name} é ${childWord} de ${parents}?`;
}

export function periodText({ from, to }: Period, isKnown: boolean): string {
  return isKnown ? String(from) : `de ${String(from)} a ${String(to)} (período estimado)`;
}

export function recordText(kind: RecordKind, office: RecordOffice, name: string): string {
  const isBirth = kind === RecordKind.BIRTH || kind === RecordKind.CHILD_BIRTH;
  const isBaptism = isBirth && office === RecordOffice.CHURCH;
  return `${isBaptism ? questionsTexts.baptism : recordTitles[kind]} de ${name}`;
}

export function unprovenText(gap: string): string {
  return `prova d${gap}`;
}

type FactGap = Exclude<GapKind, GapKind.PARENTAGE>;
