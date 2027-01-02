import type { OtherSites } from '#source/client/about/other-sites';
import { AboutTab } from '#source/client/about/about-tabs';
import { ComparedSite } from '#source/client/about/other-sites';
import { levelTexts } from '#source/client/texts/level-texts';

export const aboutTexts = {
  best: 'melhor neste ponto',
  bestHint: 'Em verde, quem se sai melhor em cada ponto.',
  certaintyColumns: ['Nível', 'O que quer dizer'],
  checked: ({ checkedOn }: OtherSites): string =>
    `Conferido nos sites oficiais em ${checkedOn}. Eles podem ter mudado depois.`,
  evidenceColumns: ['Nível', 'O que achamos'],
  evidenceTitle: 'O que cada prova vale',
  introduction:
    'O Raízes conta a história desta família a partir dos documentos. Como nem todo papel foi achado, cada parentesco tem um nível, que diz o quanto temos certeza.',
  levelsTitle: 'Os três níveis',
  outOfTree: 'Fora da árvore',
  purpose:
    'O FamilySearch e o MyHeritage são ótimos para procurar. O Raízes serve para entender o que já foi achado. Um completa o outro.',
  questions: [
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
  tabs: {
    [AboutTab.LEVELS]: 'Níveis de certeza',
    [AboutTab.SITES]: 'Outros sites',
  } satisfies Record<AboutTab, string>,
  tabsLabel: 'Assuntos',
  uses: {
    [ComparedSite.FAMILY_SEARCH]:
      'Para procurar registros de graça. Vários documentos desta árvore vieram de lá.',
    [ComparedSite.MY_HERITAGE]:
      'Para fazer o teste de DNA e comparar a sua árvore com a de outras pessoas.',
    [ComparedSite.RAIZES]:
      'Para conhecer esta família, ler os papéis e saber o quanto cada parentesco é certo.',
  } satisfies Record<ComparedSite, string>,
  usesTitle: 'Qual usar',
};
