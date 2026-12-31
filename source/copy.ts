import { countedText } from '@rafaelss95/toolkit/counted-text';

export const copy = {
  access: {
    administratorKeepsPerson:
      'Um administrador precisa de uma pessoa na árvore. Mude o perfil antes de tirar a pessoa.',
    administratorNeedsPerson:
      'Escolha primeiro quem é esta pessoa na árvore. É isso que define os ramos dela.',
    administratorPerson: 'Esta pessoa já é quem administra o acesso.',
    administratorStays: 'Quem administra o acesso não pode ser removido por aqui.',
    alreadyAllowed: 'Este e-mail já está na lista.',
    changeAccount: 'Entrar com outra conta',
    failure: 'O Raízes não abriu agora. Espere um pouco e tente de novo.',
    failureTitle: 'Algo não funcionou',
    goneEmail: 'Este e-mail não está mais na lista.',
    guestRefused: 'O acesso de visitante não permite isso.',
    invalidEmail: 'Escreva um e-mail válido.',
    otherBranch: 'Isto é de outro ramo da família. Envie como sugestão.',
    ownerKeepsProfile: 'O administrador principal não muda de perfil.',
    ownerOnly: 'Só quem é administrador principal pode fazer isso.',
    preparation: 'O acesso ao site ainda não foi configurado.',
    preparationTitle: 'Site em preparação',
    profileRefusal: 'O seu perfil de acesso não permite isso.',
    refused:
      'Este e-mail não está na lista de acesso do Raízes. Peça a quem administra o acesso para adicionar o seu e-mail, ou entre com outra conta do Google.',
    refusedTitle: 'Seu e-mail ainda não tem acesso',
    sessionEndedTitle: 'Sua visita terminou',
    signIn: 'Entre com a sua conta do Google para ver a árvore da família.',
    signInAgain: 'Entrar de novo',
    signInTitle: 'Entre para continuar',
    tryAgain: 'Tentar de novo',
  },
  backups: {
    failureSubject: 'A cópia de segurança de hoje falhou',
    failureText:
      'A cópia de segurança do Raízes não foi feita hoje, depois de três tentativas. O site continua no ar e nada foi apagado. Abra "Cópias de segurança" no menu e toque em "Fazer uma cópia agora".',
    notFound: 'Esta cópia não existe mais.',
    open: 'Abrir as cópias de segurança',
    setupMissing: 'As cópias de segurança ainda não foram ligadas neste endereço.',
    tooManyFiles:
      'São muitos arquivos para uma vez só. Uma parte já foi guardada. Toque de novo para continuar.',
  },
  calendar: { description: 'Datas da família. Atualiza sozinho.', name: 'Raízes' },
  emailNews: {
    greeting: 'Oi! A árvore da família tem novidades.',
    open: 'Abrir o Raízes',
    reason: 'Você recebe este resumo porque faz parte do Raízes. Ele só chega quando há novidade.',
    sendFailure:
      'O Gmail não aceitou o envio. Confira o endereço e a senha de app no Cloudflare e tente de novo.',
    setupMissing: 'O resumo por e-mail ainda não foi ligado.',
    stop: 'Parar de receber',
    stopHint: 'Para parar de receber, abra o sino no site e desligue "Resumo por e-mail".',
    subject: 'Novidades na árvore da família',
    suggestions: 'Sugestões',
    test: 'Este é um teste, enviado só para você.',
    tree: 'Na árvore',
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
    photoOfAnother: 'Só quem administra o site troca a foto de outra pessoa.',
    photoTooLarge: 'A foto ficou grande demais. Escolha outra.',
    pictureTooLarge: 'A imagem do documento ficou grande demais.',
    questionMissing: 'Escreva a pergunta.',
    replyMissing: 'Escreva a resposta.',
    replyNotExpected: 'Esta sugestão não está esperando resposta.',
    researchFindMissing: 'Anexe a imagem ou escreva onde achou.',
    siteName: 'Raízes',
    suggestionNotFound: 'Sugestão não encontrada.',
    tooManySubmissions: 'Muitos envios seguidos. Aguarde alguns minutos e tente novamente.',
    treeAlertNotFound: 'Este aviso não existe mais. Abra a janela de novo.',
    treeChangeNotFound: 'Mudança não encontrada.',
    treeChangeOfAnother: 'Só quem fez esta mudança, ou o administrador principal, pode desfazer.',
    unauthorized: 'Não autorizado.',
    wrongFileKind: 'Este arquivo não é foto nem PDF.',
    wrongPhotoKind: 'Este arquivo não é uma foto que o site consegue guardar.',
    wrongPictureKind: 'A imagem do documento precisa ser WebP ou JPEG.',
  },
  weekSummary: {
    added: 'Entrou na árvore',
    broken: 'Quebrou',
    greeting: 'Oi! Este é o resumo da semana no Raízes.',
    reason:
      'Você recebe este resumo porque administra o Raízes. Ele só chega quando há algo para contar.',
    strange: 'Parece estranho na árvore',
    subject: 'Resumo da semana no Raízes',
    waiting: 'Espera você',
  },
};

export function sessionEndedText(hourCount: number): string {
  const hours = countedText(hourCount, 'hora', 'horas');
  return `O acesso de visitante dura ${hours}. Entre de novo com a sua conta do Google para continuar.`;
}

export function birthdayEventText(name: string): string {
  return `Aniversário de ${name}`;
}

export function birthMemoryText(name: string, year: number): string {
  return `${name} nasceu neste dia, em ${String(year)}`;
}

export function deathMemoryText(name: string, year: number): string {
  return `Em memória de ${name}, que faleceu neste dia, em ${String(year)}`;
}

export function addedSuggestionText(count: number): string {
  return countedText(count, 'sugestão sua entrou na árvore.', 'sugestões suas entraram na árvore.');
}

export function approvedSuggestionText(count: number): string {
  return countedText(count, 'sugestão sua foi aprovada.', 'sugestões suas foram aprovadas.');
}

export function approvedWaitingText(count: number): string {
  return countedText(
    count,
    'sugestão aprovada ainda fora da árvore.',
    'sugestões aprovadas ainda fora da árvore.',
  );
}

export function brokenNoticeText(screen: string, count: number): string {
  return `${screen}, ${countedText(count, 'vez', 'vezes')}`;
}

export function newSuggestionText(count: number): string {
  return countedText(count, 'sugestão nova para conferir.', 'sugestões novas para conferir.');
}

export function questionText(count: number): string {
  return countedText(
    count,
    'pergunta para você sobre uma sugestão sua.',
    'perguntas para você sobre as suas sugestões.',
  );
}

export function refusedSuggestionText(count: number): string {
  return countedText(
    count,
    'sugestão sua não entrou na árvore.',
    'sugestões suas não entraram na árvore.',
  );
}

export function replyText(count: number): string {
  return countedText(count, 'resposta nova a uma pergunta.', 'respostas novas às perguntas.');
}

export function emailNewsTreeText(hiddenCount: number, titleCount: number): string {
  return titleCount === 0
    ? countedText(hiddenCount, 'mudança nova.', 'mudanças novas.')
    : `E mais ${countedText(hiddenCount, 'mudança.', 'mudanças.')}`;
}

export function privateNoticesText(hiddenCount: number, titleCount: number): string {
  return titleCount === 0
    ? countedText(hiddenCount, 'aviso para ver no Raízes.', 'avisos para ver no Raízes.')
    : `E mais ${countedText(hiddenCount, 'aviso.', 'avisos.')}`;
}

export function fileTooLargeText(maximumMegabytes: number): string {
  return `O arquivo passa de ${String(maximumMegabytes)} MB.`;
}

export function hypothesisPersonText(title: string): string {
  return `Hipótese: ${title}`;
}

export function messageTooLongText(maximumLength: number): string {
  return `A mensagem é longa demais (máximo de ${String(maximumLength)} caracteres).`;
}
