export const copy = {
  access: {
    administratorIsFamily: 'Quem administra o acesso entra sempre como família.',
    administratorStays: 'Quem administra o acesso não pode ser removido por aqui.',
    alreadyAllowed: 'Este e-mail já está na lista.',
    changeAccount: 'Entrar com outra conta',
    goneEmail: 'Este e-mail não está mais na lista.',
    guestRefused: 'O acesso de visitante não permite isso.',
    invalidEmail: 'Escreva um e-mail válido.',
    preparation: 'O acesso ao site ainda não foi configurado.',
    preparationTitle: 'Site em preparação',
    refused:
      'Este e-mail não está na lista de acesso do Raízes. Peça a quem administra o acesso para adicionar o seu e-mail, ou entre com outra conta do Google.',
    refusedTitle: 'Seu e-mail ainda não tem acesso',
    signIn: 'Entre com a sua conta do Google para ver a árvore da família.',
    signInTitle: 'Entre para continuar',
  },
  text: {
    actionAdjust: 'Sugerir ajuste',
    actionApprove: 'Aprovar como está',
    actionDiscard: 'Descartar (não procede)',
    chooseHypothesisAction: 'Escolha o que fazer com esta hipótese.',
    defaultAuthor: 'Familiar',
    defaultFileName: 'arquivo',
    defaultPerson: 'Novo parente / Família geral',
    emptyFile: 'O arquivo chegou vazio. Tente novamente.',
    failure: 'Não foi possível enviar agora. Tente novamente em instantes.',
    fileNotFound: 'Arquivo não encontrado.',
    hypothesisDetailsMissing: 'Conte os detalhes ou a correção.',
    hypothesisNotIdentified: 'Hipótese não identificada.',
    invalidSubmission: 'Envio inválido.',
    messageMissing: 'Escreva o que você quer acrescentar ou corrigir.',
    notFound: 'Não encontrado.',
    pageInPreparation: 'Esta página está em preparação.',
    questionMissing: 'Escreva a pergunta.',
    replyMissing: 'Escreva a resposta.',
    replyNotExpected: 'Esta sugestão não está esperando resposta.',
    researchBranchNotFound: 'Ramo não encontrado.',
    researchFindMissing: 'Anexe a imagem ou escreva onde achou.',
    siteName: 'Raízes',
    suggestionNotFound: 'Sugestão não encontrada.',
    tooManySubmissions: 'Muitos envios seguidos. Aguarde alguns minutos e tente novamente.',
    unauthorized: 'Não autorizado.',
    wrongFileKind: 'Este arquivo não é foto nem PDF.',
  },
};

export function fileTooLargeText(maximumMegabytes: number): string {
  return `O arquivo passa de ${String(maximumMegabytes)} MB.`;
}

export function hypothesisPersonText(title: string): string {
  return `Hipótese: ${title}`;
}

export function messageTooLongText(maximumLength: number): string {
  return `A mensagem é longa demais (máximo de ${String(maximumLength)} caracteres).`;
}
