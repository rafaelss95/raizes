import type { CitedPerson } from '#source/client/family/document-record';
import type { ChangeState } from '#source/client/proposals/change-state';
import { DocumentRole } from '#source/client/family/document-record';
import { Sex } from '#source/client/family/family-types';
import { Relation } from '#source/client/tree-changes/change-types';

const NAME_SEPARATOR = ' e ';
export const proposalTexts = {
  answerLabel: 'O que está escrito ali?',
  before: 'Hoje na ficha',
  born: 'Nascimento',
  changes: 'O que muda na árvore',
  choose: 'Escolher o arquivo',
  chooseHint:
    'Mande a imagem do documento no chat do Claude. Você recebe um arquivo, abre aqui e confere tudo antes de entrar na árvore.',
  chooseOther: 'Abrir outro arquivo',
  chooseTitle: 'Confira um documento lido',
  clearAnswer: 'Deixar sem ler',
  died: 'Óbito',
  documentOnly: 'Guardar o documento',
  forFamily: 'O documento entra no Acervo, para toda a família.',
  forFew: 'O documento entra no Acervo, só para você e quem aparece nele.',
  inTree: 'Na árvore',
  keepAnswer: 'Usar',
  larger: 'Aumentar',
  later: 'Deixar para depois',
  likely: 'Provável',
  likelyHint: 'Parece ser esta pessoa da árvore, mas o documento não prova.',
  newHint: 'Entra na árvore se você aprovar abaixo.',
  newPerson: 'Pessoa nova',
  opening: 'Abrindo o arquivo…',
  outside: 'Fora da árvore',
  outsideHint: 'Só aparece no texto do documento.',
  people: 'Quem aparece',
  phrase: 'Voltar à frase',
  phraseHint: 'Toque em uma frase para ver o lugar dela na imagem.',
  picture: 'Imagem do documento',
  retry: 'Tentar de novo',
  seeInPicture: 'Ver na imagem',
  sheetFailure: 'A imagem não abriu.',
  title: 'Conferir documento',
  treeStays: 'Este documento não muda nada na árvore.',
  unread: '[não deu para ler]',
  unreadHint: 'Pode deixar assim. O site mostra "não deu para ler".',
  whole: 'Ver a página inteira',
  write: 'Escrever',
  written: 'O que está escrito',
};
export const proposalProblems = {
  alreadyInTree: 'Este documento já está no Acervo.',
  brokenChange: 'Uma das mudanças do arquivo está incompleta. Peça o arquivo de novo.',
  brokenDocument: 'O documento do arquivo está incompleto. Peça o arquivo de novo.',
  brokenDoubt: 'Uma dúvida do arquivo não bate com o texto lido. Peça o arquivo de novo.',
  brokenPerson:
    'Alguém citado no arquivo não aparece nas linhas indicadas. Peça o arquivo de novo.',
  missingPicture: 'Falta uma imagem no arquivo. Peça o arquivo de novo.',
  otherFile: 'Este arquivo não é uma leitura de documento. Escolha o arquivo que veio do chat.',
  unknownPerson:
    'O arquivo fala de alguém que não está na árvore de hoje. Atualize a página ou peça o arquivo de novo.',
};
const roleNames = {
  [DocumentRole.AUTHOR]: 'Quem escreveu',
  [DocumentRole.BAPTIZED]: 'Quem foi batizado',
  [DocumentRole.BRIDE]: 'Noiva',
  [DocumentRole.CHILD]: 'Filho ou filha',
  [DocumentRole.CLERK]: 'Escrivão',
  [DocumentRole.DECEASED]: 'Quem faleceu',
  [DocumentRole.ENSLAVED]: 'Pessoa escravizada',
  [DocumentRole.FATHER]: 'Pai',
  [DocumentRole.GODFATHER]: 'Padrinho',
  [DocumentRole.GODMOTHER]: 'Madrinha',
  [DocumentRole.GRANDFATHER]: 'Avô',
  [DocumentRole.GRANDMOTHER]: 'Avó',
  [DocumentRole.GROOM]: 'Noivo',
  [DocumentRole.HEAD]: 'Chefe da casa',
  [DocumentRole.HEIR]: 'Herdeiro ou herdeira',
  [DocumentRole.INFORMANT]: 'Quem declarou',
  [DocumentRole.MENTIONED]: 'Citado no texto',
  [DocumentRole.MOTHER]: 'Mãe',
  [DocumentRole.NEWBORN]: 'Quem nasceu',
  [DocumentRole.PRIEST]: 'Padre',
  [DocumentRole.RELATIVE]: 'Parente',
  [DocumentRole.RESIDENT]: 'Quem morava ali',
  [DocumentRole.SIBLING]: 'Irmão ou irmã',
  [DocumentRole.SPOUSE]: 'Marido ou esposa',
  [DocumentRole.SUBJECT]: 'De quem é o documento',
  [DocumentRole.WITNESS]: 'Testemunha',
} satisfies Record<DocumentRole, string>;
export const stateTexts: Readonly<Record<ChangeState, string | null>> = {
  blocked: 'A árvore mudou, e esta mudança não cabe mais.',
  done: 'Já está na árvore.',
  open: null,
  waiting: 'Depende da pessoa nova acima.',
};
export const HYPOTHESIS_TEXT = 'Sai da lista de Dúvidas';
const relationWords = {
  [Relation.CHILD]: { [Sex.FEMALE]: 'Filha de', [Sex.MALE]: 'Filho de' },
  [Relation.COMPANION]: { [Sex.FEMALE]: 'Companheira de', [Sex.MALE]: 'Companheiro de' },
  [Relation.FATHER]: { [Sex.FEMALE]: 'Pai de', [Sex.MALE]: 'Pai de' },
  [Relation.MOTHER]: { [Sex.FEMALE]: 'Mãe de', [Sex.MALE]: 'Mãe de' },
  [Relation.SIBLING]: { [Sex.FEMALE]: 'Irmã de', [Sex.MALE]: 'Irmão de' },
  [Relation.SPOUSE]: { [Sex.FEMALE]: 'Esposa de', [Sex.MALE]: 'Marido de' },
} satisfies Record<Relation, Record<Sex, string>>;
const untoldWords = {
  [Relation.CHILD]: 'Filho ou filha de',
  [Relation.COMPANION]: 'Companheiro ou companheira de',
  [Relation.FATHER]: 'Pai de',
  [Relation.MOTHER]: 'Mãe de',
  [Relation.SIBLING]: 'Irmão ou irmã de',
  [Relation.SPOUSE]: 'Marido ou esposa de',
} satisfies Record<Relation, string>;

export function addedRelationText(
  relation: Relation,
  sex: Sex | null,
  names: ReadonlyArray<string>,
): string {
  const words = sex == null ? untoldWords[relation] : relationWords[relation][sex];
  return `${words} ${names.join(NAME_SEPARATOR)}`;
}

export function approveText(changeCount: number): string {
  switch (changeCount) {
    case 0:
      return proposalTexts.documentOnly;
    case 1:
      return `Aprovar ${String(changeCount)} mudança`;
  }
  return `Aprovar ${String(changeCount)} mudanças`;
}

export function approvedText(changeCount: number): string {
  switch (changeCount) {
    case 0:
      return 'O documento entrou no Acervo.';
    case 1:
      return `O documento entrou no Acervo, com ${String(changeCount)} mudança na árvore.`;
  }
  return `O documento entrou no Acervo, com ${String(changeCount)} mudanças na árvore.`;
}

export function doubtCountText(doubtCount: number): string {
  return `${String(doubtCount)} ${doubtCount === 1 ? 'dúvida' : 'dúvidas'} para você`;
}

export function enteringText(name: string): string {
  return `Entra ${name}`;
}

export function ofPersonText(label: string, name: string): string {
  return `${label} de ${name}`;
}

export function recordText(name: string): string {
  return `Ficha de ${name}`;
}

export function roleText({ role }: CitedPerson, about: string | null): string {
  return about == null ? roleNames[role] : `${roleNames[role]} de ${about}`;
}

export function savingText(stepNumber: number, stepCount: number): string {
  return `Guardando ${String(stepNumber)} de ${String(stepCount)}…`;
}

export function wrongPhraseText(quote: string): string {
  return `O arquivo cita uma frase que não está no texto lido: "${quote}". Peça o arquivo de novo.`;
}
