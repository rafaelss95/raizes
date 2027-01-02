import type { OtherSites } from '#source/client/about/other-sites';
import { AboutTab } from '#source/client/about/about-tabs';
import { ComparedSite } from '#source/client/about/other-sites';
import { levelTexts } from '#source/client/texts/level-texts';

export const aboutTexts = {
  certaintyColumns: ['Nível', 'O que quer dizer'],
  checked: ({ checkedOn }: OtherSites): string =>
    `Conferido nos sites oficiais em ${checkedOn}. Eles podem ter mudado depois.`,
  introduction:
    'O Raízes conta a história desta família a partir dos documentos. Cada parentesco tem um nível, que diz o quanto temos certeza.',
  levelsTitle: 'Os três níveis',
  outOfTree: 'Fora da árvore',
  outOfTreeReason: 'Só o nome é igual.',
  partly: ({ freePersonCount }: OtherSites): ReadonlyArray<PartlyReason> => [
    {
      text: 'No FamilySearch, quem muda a árvore escreve o motivo. No MyHeritage, cada fonte pode ter uma nota.',
      title: 'Certeza do parentesco',
    },
    {
      text: 'Nos dois, o computador lê os papéis: no FamilySearch, para a busca, e no MyHeritage, quando você pede. Aqui a leitura já está pronta, também em português de hoje.',
      title: 'Documentos já lidos',
    },
    {
      text: 'O FamilySearch guarda fotos e relatos que as pessoas enviam. O MyHeritage monta um livro automático. Aqui elas são escritas com os documentos.',
      title: 'Histórias da família',
    },
    { text: 'No MyHeritage, o dono da árvore decide quem vê.', title: 'Só por convite' },
    {
      text: `O MyHeritage é grátis até ${String(freePersonCount)} pessoas na árvore.`,
      title: 'Grátis',
    },
  ],
  partlyTitle: 'O que quer dizer "em parte"',
  purpose:
    'O FamilySearch e o MyHeritage são ótimos para procurar. O Raízes serve para entender o que já foi achado.',
  questions: [
    {
      answer:
        'Quem copiou pode ter errado um nome. Quando virmos o papel original, o parentesco passa a Confirmado.',
      question: 'Por que uma cópia não confirma?',
    },
    {
      answer:
        'O papel traz o nome do pai ou da mãe, e outras duas coisas também combinam, como a paróquia e o padrinho. Juntas, elas deixam pouca dúvida.',
      question: 'Que coisas precisam combinar?',
    },
    {
      answer:
        'Muitos papéis antigos se perderam ou ainda não foram achados. Em vez de esconder o que sabemos, mostramos o nível e, na ficha, o que falta.',
      question: 'Por que nem tudo está confirmado?',
    },
    {
      answer:
        'A árvore abre só com os confirmados. Para ver os outros, toque em Filtros e depois em Confirmação.',
      question: 'Onde estão os prováveis?',
    },
    {
      answer:
        'Sim. Ele sobe quando achamos uma prova melhor, e desce se um papel mostrar outra coisa.',
      question: 'O nível pode mudar?',
    },
    { answer: levelTexts.weakest, question: 'E se só um dos pais está confirmado?' },
    {
      answer:
        'Nomes se repetiam muito, às vezes na mesma cidade. Por isso, só o nome não põe ninguém na árvore: fica como pista em Dúvidas.',
      question: 'Por que não basta o nome ser igual?',
    },
  ],
  questionsTitle: 'Perguntas comuns',
  sitesTitle: 'Lado a lado',
  subject: 'Assunto',
  tabs: {
    [AboutTab.LEVELS]: 'Níveis de certeza',
    [AboutTab.SITES]: 'Outros sites',
  } satisfies Record<AboutTab, string>,
  tabsLabel: 'Assuntos',
  uses: ({ billionNameCount, billionRecordCount }: OtherSites): Record<ComparedSite, string> => ({
    [ComparedSite.FAMILY_SEARCH]: `Para procurar de graça entre mais de ${String(billionNameCount)} bilhões de nomes. A árvore é uma só para o mundo todo, e qualquer usuário pode mudar. Vários documentos daqui vieram de lá.`,
    [ComparedSite.MY_HERITAGE]: `Para montar a sua árvore e fazer o teste de DNA, que é pago. Tem mais de ${String(billionRecordCount)} bilhões de registros, parte deles paga.`,
    [ComparedSite.RAIZES]:
      'Para conhecer esta família, ler os papéis e saber o quanto cada parentesco é certo. A família sugere mudanças, e alguém aprova.',
  }),
  usesTitle: 'Qual usar',
};

type PartlyReason = { text: string; title: string };
