import type { OtherSites } from '#source/client/about/other-sites';

export const aboutTexts = {
  better: {
    points: ({ billionNameCount, billionRecordCount }: OtherSites): ReadonlyArray<PointTexts> => [
      {
        here: 'Só os documentos já achados desta família. Vários deles vieram do FamilySearch.',
        there: `O FamilySearch tem mais de ${String(billionNameCount)} bilhões de nomes para pesquisar, de graça. O MyHeritage tem mais de ${String(billionRecordCount)} bilhões de registros, e para ver parte deles é preciso assinar.`,
        title: 'Procurar registros',
      },
      {
        here: 'Nada chega sozinho: cada pessoa entra depois de uma pesquisa.',
        there:
          'O MyHeritage compara a sua árvore com a de outros usuários. No FamilySearch, parentes distantes completam a mesma árvore.',
        title: 'Achar parentes novos',
      },
      {
        here: 'Não tem. O FamilySearch também não.',
        there: 'O MyHeritage vende o teste, que mostra origens e parentes em comum.',
        title: 'Teste de DNA',
      },
      {
        here: 'O Raízes mostra só esta família.',
        there: 'Qualquer pessoa cria a própria árvore, de graça.',
        title: 'Começar uma árvore',
      },
    ],
    title: 'O que eles fazem melhor',
  },
  checked: ({ checkedOn }: OtherSites): string =>
    `Conferido nos sites oficiais em ${checkedOn}. Eles podem ter mudado depois.`,
  different: {
    points: ({ freePersonCount }: OtherSites): ReadonlyArray<PointTexts> => [
      {
        here: 'Cada ligação é confirmada, muito provável ou provável. O traço muda na árvore, e a ficha diz o motivo e o que falta achar.',
        there:
          'Os dois guardam as fontes na ficha de cada pessoa. O FamilySearch deixa escrever o motivo de cada mudança, e o MyHeritage, marcar a confiança em cada fonte.',
        title: 'A certeza aparece na árvore',
      },
      {
        here: 'A imagem abre com o texto já lido, e os papéis antigos também em português de hoje. A leitura usa inteligência artificial, e a família pode sugerir correções.',
        there:
          'O FamilySearch também lê manuscritos com inteligência artificial, para ajudar na busca.',
        title: 'O documento vem com a leitura',
      },
      {
        here: 'As histórias de cada ramo, as descobertas e o glossário saem dos documentos desta família.',
        there:
          'O MyHeritage monta linha do tempo e livro com os dados da árvore. O FamilySearch guarda fotos e relatos.',
        title: 'A história já vem contada',
      },
      {
        here: 'Só entra quem foi convidado, e nada muda na árvore sem a aprovação de quem administra.',
        there:
          'No FamilySearch, a árvore é uma só, e qualquer usuário pode mudar os dados de quem já faleceu. No MyHeritage, cada família tem o próprio site. Os dois escondem os dados de quem está vivo.',
        title: 'A árvore é só da família',
      },
      {
        here: 'De graça para a família, sem anúncio e sem limite de pessoas.',
        there: `O FamilySearch também é gratuito. No MyHeritage, o plano gratuito vai até ${String(freePersonCount)} pessoas.`,
        title: 'Sem assinatura',
      },
    ],
    title: 'O que é diferente aqui',
  },
  here: 'Aqui',
  introduction:
    'O FamilySearch e o MyHeritage são ótimos para procurar. O Raízes serve para ver e entender o que já se achou desta família, com a prova ao lado. Um não substitui o outro.',
  there: 'Lá',
};

type PointTexts = { here: string; there: string; title: string };
