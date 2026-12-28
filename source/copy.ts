export const copy = {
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
    pageNotFound: 'Não encontrado',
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
