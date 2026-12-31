import { Proof, Sex } from '#source/client/family/family-types';
import { Relation } from '#source/client/tree-changes/change-types';

const WORD_SEPARATOR = ', ';
export const proofNames = {
  [Proof.BOOK]: 'Só em livro',
  [Proof.CERTIFICATE]: 'Certidão',
  [Proof.DOCUMENT]: 'Outro documento',
  [Proof.FAMILY]: 'Informado pela família',
  [Proof.INDEXED]: 'Índice, sem ver a imagem',
  [Proof.ORIGINAL]: 'Registro original lido',
  [Proof.PROBABLE]: 'Provável, por indícios',
} satisfies Record<Proof, string>;
export const parentageProofNames: Readonly<Partial<Record<Proof, string>>> = {
  [Proof.CERTIFICATE]: proofNames[Proof.CERTIFICATE],
  [Proof.DOCUMENT]: proofNames[Proof.DOCUMENT],
  [Proof.FAMILY]: 'Confirmado pela família',
  [Proof.ORIGINAL]: proofNames[Proof.ORIGINAL],
  [Proof.PROBABLE]: 'Provável',
};
export const relationNames = {
  [Relation.CHILD]: 'Filho ou filha',
  [Relation.COMPANION]: 'Companheiro ou companheira, sem casamento',
  [Relation.FATHER]: 'Pai',
  [Relation.MOTHER]: 'Mãe',
  [Relation.SIBLING]: 'Irmão ou irmã',
  [Relation.SPOUSE]: 'Marido ou esposa',
} satisfies Record<Relation, string>;
export const treeChangesTexts = {
  about: 'De quem é esta informação?',
  aboutHint: 'Para um parente novo, escolha alguém ligado a ele e abra a aba "Parente novo".',
  add: 'Colocar na árvore',
  after: 'Agora',
  approveAdd: 'Aprovar e colocar na árvore',
  approveOnly: 'Só aprovar, sem mudar a árvore',
  attachmentsStay: 'Os anexos continuam guardados na sugestão. Eles não entram no Acervo sozinhos.',
  before: 'Antes',
  certainty: 'Como sabemos',
  choosePerson: 'Escolha uma pessoa',
  couple: 'Os dois eram casados',
  date: 'Data',
  dateExample: ({ day, year }: ExampleDates): string =>
    `Ex.: ${day}, ${year} ou por volta de ${year}`,
  dateProblem: ({ day, month, year }: ExampleDates): string =>
    `Escreva a data como ${day}, ${month}, ${year} ou por volta de ${year}.`,
  dead: 'Já faleceu',
  details: 'Detalhes',
  detailsExample: 'Ex.: em casa, registro no cartório do bairro',
  doubtMissing: 'O que falta para provar (opcional)',
  doubtMissingExample: 'Ex.: o registro de casamento dos pais',
  doubtReason: 'Por que é provável?',
  doubtReasonExample: 'Ex.: pode ser outra pessoa com o mesmo nome',
  doubtReasonMissing: 'Escreva por que é provável. Uma frase curta basta.',
  edit: 'Editar',
  empty: 'Nenhuma mudança ainda.',
  emptyHint: 'O que você mudar na árvore pelo site aparece aqui, com o botão para desfazer.',
  emptyValue: 'vazio',
  history: 'Histórico da árvore',
  hypothesisClose: 'Tirar a hipótese da lista de Dúvidas',
  hypothesisFailure: 'A ficha mudou, mas a hipótese continua em Dúvidas. Tente descartar por lá.',
  hypothesisHint:
    'A hipótese sai da lista de Dúvidas. Quem enviou recebe um aviso. Dá para desfazer no Histórico da árvore.',
  likelyDetailsMissing: 'Em Detalhes, escreva por que é provável. Uma frase curta basta.',
  loading: 'Carregando…',
  name: 'Nome completo',
  nameMissing: 'Escreva o nome.',
  newNote: 'Nota',
  notes: 'Notas',
  notesHint: 'Deixe uma linha em branco entre uma nota e outra.',
  otherParent: 'Outro responsável',
  parentSexMissing:
    'Antes, escolha o sexo desta pessoa na aba de dados, para sabermos se é o pai ou a mãe.',
  parentage: 'Como sabemos quem são os pais',
  parentageHint:
    'Vale para o pai e para a mãe. Escolha "Confirmado pela família" quando alguém conhece ou conheceu a pessoa.',
  personMissing: 'Escolha a pessoa.',
  place: 'Lugar',
  placeExample: 'Ex.: Gramado/RS',
  placeHint:
    'Uma cidade que ainda não está no Mapa aparece só na ficha, até a posição dela entrar nos dados.',
  redo: 'Refazer',
  relation: 'Quem é',
  saving: 'Salvando…',
  sex: 'Sexo',
  sexes: { [Sex.FEMALE]: 'Mulher', [Sex.MALE]: 'Homem' } satisfies Record<Sex, string>,
  source: 'Fonte',
  sourceExample: 'Ex.: certidão de nascimento',
  suggestionNote: 'Recado para quem enviou (opcional)',
  tabData: 'Dados',
  tabHistory: 'Histórico',
  tabRelative: 'Parente novo',
  tabsLabel: 'Partes da edição',
  toldByFamily: 'informado pela família',
  undo: 'Desfazer',
  undone: 'Desfeita',
  unknown: 'Não sei',
  untold: 'Não informado',
  withoutChanges: 'Nada mudou ainda.',
};

export function doneText(isUndone: boolean): string {
  return isUndone ? 'Mudança desfeita.' : 'A mudança voltou para a árvore.';
}

export function madeByText(name: string, moment: string, suggestedBy: string): string {
  const made = [name, moment].filter((part) => part.length > 0).join(WORD_SEPARATOR);
  return suggestedBy.length === 0 ? made : `${made}. Sugestão de ${suggestedBy}`;
}

export function noteFromText(text: string, author: string): string {
  return `${text} (informado por ${author})`;
}

export function toldByText(author: string): string {
  return `informado por ${author}`;
}

export function undoLabel(isUndone: boolean, title: string): string {
  return `${isUndone ? treeChangesTexts.redo : treeChangesTexts.undo}: ${title}`;
}

type ExampleDates = { day: string; month: string; year: string };
