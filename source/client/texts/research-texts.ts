const SENTENCE_END_PATTERN = /[.!?]$/u;
export const researchTexts = {
  attach: 'Escolher foto ou PDF',
  back: 'O que falta descobrir',
  botTitle: 'Texto para o bot',
  cancel: 'Cancelar',
  checked: 'Conferido',
  checkedDetail: 'O Claude lê o que você enviou e prepara a mudança',
  copied: 'Copiado. Agora é só colar no bot.',
  copy: 'Copiar para o bot',
  copyFailed: 'Não deu para copiar. O texto está selecionado.',
  findHint: 'A árvore não muda na hora. O registro é conferido e entra na próxima publicação.',
  findMissing: 'Anexe a imagem ou escreva onde achou.',
  found: 'Já achei',
  foundMore: 'Enviar mais',
  inTree: 'Na árvore',
  inTreeDetail: 'Depois da próxima publicação',
  loading: 'Carregando os ramos…',
  missing: 'Falta',
  nextRecord: 'Próximo registro',
  nonePaused: 'Nenhum ramo parado.',
  nonePausedHint: 'Se as pistas de um ramo acabarem, ele espera aqui até surgir uma nova.',
  noneSent: 'Nada enviado ainda.',
  noneSentHint: 'Quando você achar um registro, toque em Já achei e ele aparece aqui.',
  noneToSearch: 'Nenhum registro para buscar.',
  noneToSearchHint: 'Quando faltar um documento, ele aparece aqui com o lugar onde procurar.',
  noteExample: (book: number, sheet: number): string => `Ex.: livro ${book}, folha ${sheet}`,
  noteLabel: 'Link, livro e folha (opcional)',
  nothingYet: 'Nada anotado.',
  probable: 'Provável',
  proven: 'Provado',
  retry: 'Tentar de novo',
  saved: 'Guardado',
  seeSearches: 'Ver o que buscar',
  send: 'Enviar',
  sending: 'Enviando…',
  sent: 'Guardado. Agora falta conferir.',
  sentTitle: 'Você enviou',
  situation: 'Situação',
  tabPaused: 'Sem pista',
  tabSent: 'Enviados',
  tabToSearch: 'Para buscar',
  tabsLabel: 'Situação dos ramos',
  title: 'O que falta descobrir',
  waitingCheck: 'Esperando conferência',
};

export function botRequestText(request: BotRequest): string {
  const { consulted, known, missing, names, record, where } = request;
  return `Procure este registro: ${sentence(record)}
Onde: ${sentence(where)}

Nomes para testar: ${sentence(names)}
O que já está provado: ${sentence(known)}
Já consultado: ${sentence(consulted)}
O que falta descobrir: ${sentence(missing)}

Regras: só consulte, não altere nada no FamilySearch. Não invente. Se ficar em dúvida entre duas pessoas com o mesmo nome, mostre as duas.

Responda com: a imagem, o link, o livro e a folha, o texto copiado como está e o que ele prova. Se não achar, diga quais livros e anos você olhou.`;
}

export function missingText(missing: string): string {
  return `Falta: ${missing}`;
}

export function searchText(record: string): string {
  return `Buscar: ${record}`;
}

function sentence(text: string): string {
  return SENTENCE_END_PATTERN.test(text) ? text : `${text}.`;
}

type BotRequest = {
  consulted: string;
  known: string;
  missing: string;
  names: string;
  record: string;
  where: string;
};
