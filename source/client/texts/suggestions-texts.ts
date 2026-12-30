import { SuggestionEventKind, SuggestionStatus } from '#source/infrastructure/wire-format';

export const suggestionsTexts = {
  added: 'Já entrou na árvore',
  approve: 'Aprovar',
  approveExample: 'Ex.: Obrigado! Vou colocar na ficha.',
  approveHint: 'A sugestão entra na fila de mudanças da árvore. Quem enviou recebe um aviso.',
  approveNote: 'Recado para quem enviou (opcional)',
  ask: 'Pedir informação',
  askExample: 'Ex.: De que ano é a foto? Quem aparece nela?',
  askHint: 'Quem enviou recebe um aviso e responde por aqui.',
  askNote: 'O que você quer perguntar?',
  back: 'Sugestões',
  birth: 'Nascimento',
  cancel: 'Cancelar',
  confirmApproval: 'Confirmar aprovação',
  confirmQuestion: 'Enviar pergunta',
  confirmRefusal: 'Confirmar recusa',
  conversation: 'Andamento',
  current: 'O que está na ficha hoje',
  death: 'Óbito',
  emptyOwn: 'Você ainda não enviou nenhuma sugestão.',
  emptyOwnHint: 'Conte uma data, uma história ou mande uma foto. A resposta aparece aqui.',
  files: 'Anexos',
  hypothesis: 'Hipótese',
  loading: 'Carregando as sugestões…',
  marriage: 'Casamento',
  noneNew: 'Nenhuma sugestão nova.',
  noneNewHint: 'O que a família enviar pelo site aparece aqui para você revisar.',
  noneResolved: 'Nada resolvido ainda.',
  noneResolvedHint: 'As sugestões que você aprovar ou recusar ficam guardadas aqui.',
  noneWaiting: 'Nenhuma pergunta em aberto.',
  noneWaitingHint: 'Quando você pedir mais informação, a sugestão espera a resposta aqui.',
  openPerson: 'Abrir a ficha',
  parents: 'Pais',
  person: 'Pessoa',
  received: 'Sugestões recebidas',
  refuse: 'Recusar',
  refuseExample: 'Ex.: A certidão mostra outra data.',
  refuseHint: 'A sugestão continua guardada em Resolvidas. Quem enviou vê o motivo.',
  refuseNote: 'Motivo (opcional)',
  reopen: 'Voltar para Novas',
  reply: 'Enviar resposta',
  replyExample: 'Conte o que você sabe. Se não souber, pode dizer isso também.',
  replyNote: 'Sua resposta',
  replyOwn: 'Responder',
  replySent: 'Resposta enviada.',
  retry: 'Tentar novamente',
  saving: 'Salvando…',
  sent: 'Sugestões enviadas',
  subject: 'Assunto',
  suggest: 'Sugerir informação',
  tabResolved: 'Resolvidas',
  tabToReview: 'Novas',
  tabWaiting: 'Esperando',
  tabsLabel: 'Situação das sugestões',
  textMissing: 'Escreva o texto antes de enviar.',
  unknown: 'Nada anotado ainda',
  unknownSender:
    'Esta sugestão chegou antes de o site guardar quem enviou. A resposta fica anotada, mas ninguém recebe aviso.',
};
const doneTexts = {
  [SuggestionStatus.ADDED]: 'A sugestão entrou na árvore.',
  [SuggestionStatus.APPROVED]: 'Sugestão aprovada.',
  [SuggestionStatus.PENDING]: 'A sugestão voltou para Novas.',
  [SuggestionStatus.REFUSED]: 'Sugestão recusada.',
  [SuggestionStatus.REVIEWED]: 'Sugestão revisada.',
  [SuggestionStatus.WAITING]: 'Pergunta enviada.',
} satisfies Record<SuggestionStatus, string>;
const reviewerStatusTexts = {
  [SuggestionStatus.ADDED]: 'Já está na árvore',
  [SuggestionStatus.APPROVED]: 'Aprovada, falta entrar na árvore',
  [SuggestionStatus.PENDING]: 'Nova',
  [SuggestionStatus.REFUSED]: 'Recusada',
  [SuggestionStatus.REVIEWED]: 'Revisada',
  [SuggestionStatus.WAITING]: 'Esperando resposta',
} satisfies Record<SuggestionStatus, string>;
const senderStatusTexts = {
  ...reviewerStatusTexts,
  [SuggestionStatus.PENDING]: 'Em análise',
  [SuggestionStatus.WAITING]: 'Falta a sua resposta',
} satisfies Record<SuggestionStatus, string>;
const eventTexts = {
  [SuggestionEventKind.ADDED]: 'Entrou na árvore',
  [SuggestionEventKind.APPROVED]: 'Aprovada',
  [SuggestionEventKind.QUESTION]: 'Pergunta',
  [SuggestionEventKind.REFUSED]: 'Recusada',
  [SuggestionEventKind.REOPENED]: 'Voltou para análise',
  [SuggestionEventKind.REPLY]: 'Resposta',
} satisfies Record<SuggestionEventKind, string>;

export function doneText(status: SuggestionStatus): string {
  return doneTexts[status];
}

export function eventText(kind: SuggestionEventKind): string {
  return eventTexts[kind];
}

export function fileCountText(fileCount: number, isSingle: boolean): string {
  return `${String(fileCount)} ${isSingle ? 'anexo' : 'anexos'}`;
}

export function openFileText(fileName: string): string {
  return `Abrir ${fileName}`;
}

export function statusText(status: SuggestionStatus, isReviewer: boolean): string {
  return (isReviewer ? reviewerStatusTexts : senderStatusTexts)[status];
}
