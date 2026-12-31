export function agentPromptText(prompt: AgentPrompt): string {
  const { consulted, facts, hypotheses, missing, names, notes, question, routes, searchHints } =
    prompt;
  return [
    `Você é um pesquisador de genealogia. Objetivo: responder a esta pergunta com documentos.\n${question}`,
    listText('O que falta na árvore:', missing),
    listText('O que já se sabe:', facts),
    listText('Hipóteses em aberto, ainda sem prova:', hypotheses),
    listText('Notas da pesquisa:', notes),
    listText('Já consultado, não precisa repetir:', consulted),
    listText('Onde a pesquisa parou, para procurar primeiro:', searchHints),
    listText(
      'Onde mais procurar. É uma sugestão pelo lugar e pela época, então confirme se o livro existe:',
      routes,
    ),
    listText('Nomes e grafias para testar, um grupo por pessoa:', names),
    listText('Traga de volta, para cada registro:', [
      'a imagem e o link direto',
      'a fonte exata: acervo, livro, folha, número do termo e data',
      'o texto copiado como está no original, com [?] no que não der para ler',
      'o que ele prova, o que só sugere e o que continua em aberto',
      'se não achar, quais livros e anos você olhou',
    ]),
    listText('Regras:', [
      'não invente nomes, datas, lugares nem fontes',
      'separe fato provado, pista forte e hipótese',
      'se houver duas pessoas com o mesmo nome, mostre as duas',
      'árvore de outra pessoa na internet é pista, não prova',
      'só consulte: não altere nada no FamilySearch, não fale com ninguém e não peça certidões',
    ]),
  ]
    .filter((part) => part.length > 0)
    .join('\n\n');
}

function listText(title: string, items: ReadonlyArray<string>): string {
  return items.length === 0 ? '' : [title, ...items.map((item) => `- ${item}`)].join('\n');
}

type AgentPrompt = {
  consulted: ReadonlyArray<string>;
  facts: ReadonlyArray<string>;
  hypotheses: ReadonlyArray<string>;
  missing: ReadonlyArray<string>;
  names: ReadonlyArray<string>;
  notes: ReadonlyArray<string>;
  question: string;
  routes: ReadonlyArray<string>;
  searchHints: ReadonlyArray<string>;
};
