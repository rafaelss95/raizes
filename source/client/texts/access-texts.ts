export const accessTexts = {
  addedAt: 'Adicionado em',
  addedBy: 'por',
  administrator: 'Administra o acesso',
  allow: 'Adicionar e-mail',
  allowNote: 'A pessoa poderá entrar no Raízes com esta conta do Google.',
  allowed: 'E-mail adicionado. A pessoa já pode entrar.',
  block: 'Remover acesso',
  cancel: 'Cancelar',
  close: 'Fechar',
  confirm: 'Confirmar',
  email: 'E-mail',
  emailHint: 'Use o e-mail da conta do Google da pessoa.',
  emailPlaceholder: 'pessoa@exemplo.com',
  emptyList: 'Nenhum e-mail na lista.',
  failure: 'Não foi possível concluir agora. Tente novamente em instantes.',
  list: 'E-mails autorizados',
  loading: 'Carregando a lista…',
  nobody: 'Sem pessoa ligada',
  note: 'Só os e-mails desta lista podem entrar no Raízes.',
  person: 'Pessoa da árvore (opcional)',
  personNote: 'Com a pessoa ligada, o site já abre reconhecendo quem entrou.',
  remove: 'Remover',
  retry: 'Tentar novamente',
  saving: 'Salvando…',
  sessionEnded: 'A sua sessão terminou. Atualize a página e entre de novo.',
  title: 'Acesso ao sistema',
};

export function blockEmailText(email: string): string {
  return `Tem certeza que deseja remover o acesso de ${email}? A pessoa deixa de entrar no Raízes em cerca de um minuto. As sugestões que ela já enviou continuam guardadas.`;
}

export function blockedEmailText(email: string): string {
  return `O acesso de ${email} foi removido.`;
}

export function linkedPersonText(email: string, isLinked: boolean): string {
  return isLinked
    ? `Pessoa de ${email} salva. Vale na próxima vez que o site for aberto, em cerca de um minuto.`
    : `${email} ficou sem pessoa ligada.`;
}

export function personOfEmailText(email: string): string {
  return `Pessoa da árvore de ${email}`;
}

export function removeEmailText(email: string): string {
  return `Remover o acesso de ${email}`;
}
