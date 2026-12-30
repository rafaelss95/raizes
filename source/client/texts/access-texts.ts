import { AccessKind } from '#source/infrastructure/access-kind';

export const accessKindTexts = {
  [AccessKind.FAMILY]: 'Família',
  [AccessKind.GUEST]: 'Visitante',
} satisfies Record<AccessKind, string>;
export const accessTexts = {
  addedAt: 'Adicionado em',
  addedBy: 'por',
  administrator: 'Administra',
  allow: 'Adicionar e-mail',
  allowed: 'E-mail adicionado. A pessoa já pode entrar.',
  block: 'Remover acesso',
  cancel: 'Cancelar',
  choosePerson: 'Escolher pessoa',
  close: 'Fechar',
  confirm: 'Confirmar',
  email: 'E-mail',
  emailPlaceholder: 'pessoa@exemplo.com',
  emptyList: 'Nenhum e-mail na lista.',
  failure: 'Não foi possível concluir agora. Tente novamente em instantes.',
  familyNote: 'Use o e-mail da conta do Google. A família vê e envia tudo.',
  guestNote:
    'Use o e-mail da conta do Google. O visitante vê a árvore e as histórias de quem já faleceu. De quem está vivo, vê só o nome.',
  kind: 'Perfil',
  list: 'E-mails autorizados',
  loading: 'Carregando a lista…',
  nobody: 'Nenhuma pessoa',
  note: 'Só os e-mails desta lista podem entrar no Raízes.',
  openTerm: 'Sem prazo',
  person: 'Quem é na árvore',
  personNote:
    'Escolha em "Quem é na árvore" a pessoa que usa cada e-mail. O site já abre na visão dela e mostra o parentesco de todos com ela.',
  remove: 'Remover',
  retry: 'Tentar novamente',
  saving: 'Salvando…',
  term: 'Prazo do visitante',
  title: 'Acesso ao sistema',
};

export function accessChangedText(email: string, kind: AccessKind): string {
  return `${email} agora entra como ${accessKindTexts[kind].toLowerCase()}. Vale em cerca de um minuto.`;
}

export function blockEmailText(email: string): string {
  return `Tem certeza que deseja remover o acesso de ${email}? A pessoa deixa de entrar no Raízes em cerca de um minuto. As sugestões que ela já enviou continuam guardadas.`;
}

export function blockedEmailText(email: string): string {
  return `O acesso de ${email} foi removido.`;
}

export function linkedPersonText(email: string, isLinked: boolean): string {
  return isLinked
    ? `O site já sabe quem usa ${email}. Vale na próxima vez que a pessoa abrir o Raízes, em cerca de um minuto.`
    : `${email} ficou sem pessoa escolhida.`;
}

export function removeEmailText(email: string): string {
  return `Remover o acesso de ${email}`;
}

export function renewedTermText(dayCount: number, isOne: boolean): string {
  return `${termText(dayCount, isOne)} a partir de hoje`;
}

export function savedTermText(day: string, hasEnded: boolean): string {
  return hasEnded ? `Terminou em ${day}` : `Até ${day}`;
}

export function termText(dayCount: number, isOne: boolean): string {
  return `${String(dayCount)} ${isOne ? 'dia' : 'dias'}`;
}
