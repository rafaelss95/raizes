import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Search } from '#source/client/family/family-types';
import type { SharedPlace } from '#source/client/questions/shared-place';
import { RequestReason } from '#source/client/questions/request-reason';
import { agentRules, joinedText, listText } from '#source/client/texts/agent-prompt-text';
import { listedText } from '#source/client/texts/joined-text';

const LANGUAGE = 'pt-BR';
export const requestTexts = {
  askAgain: 'Pedir de novo',
  building: 'Montando o zip…',
  download: 'Baixar o pedido',
  empty: 'Nada novo para pedir agora.',
  emptyHint:
    'Tudo o que dá para procurar já foi pedido. Quando surgir uma pista, ela aparece aqui.',
  failure: 'Não deu para montar o zip. Confira a internet e tente de novo.',
  hint: 'O que mais vale procurar, em ordem. Baixe e mande o arquivo ao seu agente.',
  marked: 'Baixado. Estas dúvidas ficam marcadas como já pedidas.',
  newClue: 'com pista',
  next: 'Vai neste pedido',
  open: 'Montar pedido de pesquisa',
  reopened: 'Volta no próximo pedido.',
  title: 'Pedido de pesquisa',
  waiting: 'Já pedido, esperando resposta',
};
export const requestFileTexts = {
  answers: 'buscas.json',
  clues: 'Pistas das buscas já feitas. Comece por elas:',
  empties: 'Já procurado sem achar. Não repita o mesmo livro, a menos que mude a grafia:',
  guide: 'PROMPT.md',
  item: 'PEDIDO.md',
  pictures: 'Imagens nesta pasta:',
};
const reasonTexts = {
  [RequestReason.FACTS]: 'Completa datas e documentos',
  [RequestReason.NEW_GENERATION]: 'Abre uma geração nova',
  [RequestReason.OTHER]: 'Outros parentes e hipóteses',
  [RequestReason.PROBABLE_LINK]: 'Prova uma ligação ainda sem prova',
} satisfies Record<RequestReason, string>;

export function laterText(count: number): string {
  return count === 1
    ? 'Mais uma dúvida fica para o pedido seguinte.'
    : `Mais ${String(count)} dúvidas ficam para os pedidos seguintes.`;
}

export function reasonText(reason: RequestReason, hasClue: boolean): string {
  return hasClue ? `${reasonTexts[reason]}, ${requestTexts.newClue}` : reasonTexts[reason];
}

export function requestFileName(day: string): string {
  return `raizes-pedido-${day}.zip`;
}

export function requestGuideText({ folders, places, titles, today }: RequestGuide): string {
  return `${joinedText([
    `# Pedido de pesquisa (${today.toLocaleDateString(LANGUAGE)})`,
    `Você é um pesquisador de genealogia. Responda às perguntas abaixo com documentos, na ordem. Cada pasta tem um ${requestFileTexts.item} com o que já se sabe, as pistas e onde procurar.`,
    `## Ordem\n\n${titles.map((title, index) => `${String(index + 1)}. ${title} Pasta: \`${folders[index] ?? ''}\``).join('\n')}`,
    places.length === 0
      ? ''
      : `## Lugares que se repetem\n\n${listText(
          'Leia cada livro uma vez só, procurando todos:',
          places.map(
            ({ orders, place }) => `${place}: perguntas ${listedText(orders.map(String))}`,
          ),
        )}`,
    `## Regras\n\n${bulletsText([
      ...agentRules,
      'pule o que você já entregou ou já está fazendo por um pedido anterior, e diga o que pulou',
      'leia sempre a imagem, não só o índice',
      'nome igual não prova nada: só vale se os pais, o cônjuge, os filhos ou a data baterem',
      'não procure nem copie nada sobre saúde ou causa da morte',
    ])}`,
    `## Como entregar\n\n${bulletsText([
      'se aparecerem pais ou avós que faltam, mande esse registro na hora, sem esperar o resto',
      'no mais, um zip só, com uma pasta por pergunta, com o mesmo nome da pasta daqui',
      'a imagem inteira de cada achado em PDF, sem borda, com o nome "Ano fato pessoa"',
      'um TEXTO.md por pasta: link (ARK), número do filme, livro, folha, termo, data e o texto copiado como está, com [?] no que não der para ler',
      'em cada achado, diga o que ele prova, o que é pista forte e o que é hipótese',
      `o arquivo ${requestFileTexts.answers} preenchido, como explicado abaixo`,
    ])}`,
    `## O arquivo ${requestFileTexts.answers}\n\nO site lê este arquivo sozinho, para não pedir de novo o que você já olhou. Mantenha os nomes dos campos e os códigos de \`personIds\`. Repita a entrada quantas vezes precisar, uma por busca:\n\n${bulletsText(
      [
        '`outcome`: `empty` para o que foi lido sem achar, `clue` para uma pista nova a seguir',
        '`text`: uma ou duas frases com acervo, livro, anos e imagens lidas, ou com a pista',
        '`address`: o link do livro ou da imagem, se houver',
        `\`createdAt\`: o dia da busca, como ${today.toISOString()}`,
      ],
    )}\n\nEntrada com \`text\` vazio é ignorada. O que você achou vai no TEXTO.md, não aqui.`,
  ])}\n`;
}

export function requestItemTitle(order: number, title: string, reason: RequestReason): string {
  return `# ${String(order)}. ${title}\n\nPor que está aqui: ${reasonTexts[reason].toLowerCase()}.`;
}

export function searchText({ address, createdAt, text }: Search): string {
  const day = instantOrNull(createdAt)?.toLocaleDateString(LANGUAGE);
  return [text, day == null ? '' : `(${day})`, address ?? '']
    .filter((part) => part.length > 0)
    .join(' ');
}

export function waitingSinceText(moment: string, isRead: boolean): string {
  const day = instantOrNull(moment)?.toLocaleDateString(LANGUAGE) ?? '';
  return isRead ? `Pedido em ${day}. Depois disso, já houve busca sem achar.` : `Pedido em ${day}`;
}

function bulletsText(items: ReadonlyArray<string>): string {
  return items.map((item) => `- ${item}`).join('\n');
}

type RequestGuide = {
  folders: ReadonlyArray<string>;
  places: ReadonlyArray<SharedPlace>;
  titles: ReadonlyArray<string>;
  today: Date;
};
