import type { OtherSites } from '#source/client/about/other-sites';
import { ComparedSite } from '#source/client/about/other-sites';

const { FAMILY_SEARCH, MY_HERITAGE, RAIZES } = ComparedSite;
const readingRows = [
  {
    cells: {
      [FAMILY_SEARCH]: 'Pesquisar em uma árvore do mundo todo',
      [MY_HERITAGE]: 'Montar a sua árvore',
      [RAIZES]: 'Conhecer esta família',
    },
    title: 'Para que serve',
    winners: [],
  },
  {
    cells: {
      [FAMILY_SEARCH]: 'Motivo de cada mudança',
      [MY_HERITAGE]: 'Nota em cada fonte',
      [RAIZES]: 'No traço da árvore e na ficha',
    },
    title: 'Certeza de cada parentesco',
    winners: [RAIZES],
  },
  {
    cells: {
      [FAMILY_SEARCH]: 'Automática, para a busca',
      [MY_HERITAGE]: 'Automática, quando você pede',
      [RAIZES]: 'Já pronta, e em português de hoje',
    },
    title: 'Leitura dos documentos',
    winners: [RAIZES],
  },
  {
    cells: {
      [FAMILY_SEARCH]: 'Fotos e relatos enviados',
      [MY_HERITAGE]: 'Livro automático',
      [RAIZES]: 'Escritas com os documentos',
    },
    title: 'Histórias da família',
    winners: [RAIZES],
  },
  {
    cells: {
      [FAMILY_SEARCH]: 'Todos, menos os vivos',
      [MY_HERITAGE]: 'Quem o dono do site deixar',
      [RAIZES]: 'Só quem foi convidado',
    },
    title: 'Quem vê',
    winners: [],
  },
  {
    cells: {
      [FAMILY_SEARCH]: 'Qualquer usuário',
      [MY_HERITAGE]: 'Quem o dono do site escolher',
      [RAIZES]: 'A família sugere, e alguém aprova',
    },
    title: 'Quem muda a árvore',
    winners: [],
  },
] as const satisfies ReadonlyArray<ComparedRow>;
const toolRows = [
  {
    cells: {
      [FAMILY_SEARCH]: 'Sim, de registros',
      [MY_HERITAGE]: 'Sim, e de outras árvores',
      [RAIZES]: 'Não',
    },
    title: 'Pistas automáticas',
    winners: [FAMILY_SEARCH, MY_HERITAGE],
  },
  {
    cells: { [FAMILY_SEARCH]: 'Não', [MY_HERITAGE]: 'Sim, pago', [RAIZES]: 'Não' },
    title: 'Teste de DNA',
    winners: [MY_HERITAGE],
  },
  {
    cells: { [FAMILY_SEARCH]: 'Sim', [MY_HERITAGE]: 'Sim', [RAIZES]: 'Não' },
    title: 'Criar a sua própria árvore',
    winners: [FAMILY_SEARCH, MY_HERITAGE],
  },
] as const satisfies ReadonlyArray<ComparedRow>;
export const siteNames = {
  [FAMILY_SEARCH]: 'FamilySearch',
  [MY_HERITAGE]: 'MyHeritage',
  [RAIZES]: 'Raízes',
} satisfies Record<ComparedSite, string>;

export function comparedRows(sites: OtherSites): ReadonlyArray<ComparedRow> {
  return [readingRows, countedRows(sites), toolRows].flat();
}

function countedRows(sites: OtherSites): ReadonlyArray<ComparedRow> {
  return [
    {
      cells: {
        [FAMILY_SEARCH]: 'Grátis',
        [MY_HERITAGE]: `Grátis até ${String(sites.freePersonCount)} pessoas`,
        [RAIZES]: 'Grátis',
      },
      title: 'Preço',
      winners: [RAIZES, FAMILY_SEARCH],
    },
    {
      cells: {
        [FAMILY_SEARCH]: `Mais de ${String(sites.billionNameCount)} bilhões de nomes`,
        [MY_HERITAGE]: `Mais de ${String(sites.billionRecordCount)} bilhões, parte paga`,
        [RAIZES]: 'Só os documentos desta família',
      },
      title: 'Registros para pesquisar',
      winners: [FAMILY_SEARCH, MY_HERITAGE],
    },
  ];
}

type ComparedRow = {
  cells: Record<ComparedSite, string>;
  title: string;
  winners: ReadonlyArray<ComparedSite>;
};
