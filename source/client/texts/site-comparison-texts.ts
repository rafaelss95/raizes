import { ComparedSite, SiteAnswer } from '#source/client/about/other-sites';

const { FAMILY_SEARCH, MY_HERITAGE, RAIZES } = ComparedSite;
const { ABSENT, PARTLY, YES } = SiteAnswer;
export const comparedSubjects = [
  {
    answers: { [FAMILY_SEARCH]: PARTLY, [MY_HERITAGE]: PARTLY, [RAIZES]: YES },
    title: 'Certeza do parentesco',
  },
  {
    answers: { [FAMILY_SEARCH]: PARTLY, [MY_HERITAGE]: PARTLY, [RAIZES]: YES },
    title: 'Documentos já lidos',
  },
  {
    answers: { [FAMILY_SEARCH]: PARTLY, [MY_HERITAGE]: PARTLY, [RAIZES]: YES },
    title: 'Histórias da família',
  },
  {
    answers: { [FAMILY_SEARCH]: ABSENT, [MY_HERITAGE]: PARTLY, [RAIZES]: YES },
    title: 'Só por convite',
  },
  { answers: { [FAMILY_SEARCH]: YES, [MY_HERITAGE]: PARTLY, [RAIZES]: YES }, title: 'Grátis' },
  {
    answers: { [FAMILY_SEARCH]: YES, [MY_HERITAGE]: YES, [RAIZES]: ABSENT },
    title: 'Bilhões de registros',
  },
  {
    answers: { [FAMILY_SEARCH]: YES, [MY_HERITAGE]: YES, [RAIZES]: ABSENT },
    title: 'Pistas automáticas',
  },
  {
    answers: { [FAMILY_SEARCH]: ABSENT, [MY_HERITAGE]: YES, [RAIZES]: ABSENT },
    title: 'Teste de DNA',
  },
  {
    answers: { [FAMILY_SEARCH]: YES, [MY_HERITAGE]: YES, [RAIZES]: ABSENT },
    title: 'Criar a sua árvore',
  },
] as const satisfies ReadonlyArray<ComparedSubject>;
export const answerNames = { [ABSENT]: 'Não', [PARTLY]: 'Em parte', [YES]: 'Sim' } satisfies Record<
  SiteAnswer,
  string
>;
export const siteNames = {
  [FAMILY_SEARCH]: 'FamilySearch',
  [MY_HERITAGE]: 'MyHeritage',
  [RAIZES]: 'Raízes',
} satisfies Record<ComparedSite, string>;

type ComparedSubject = { answers: Record<ComparedSite, SiteAnswer>; title: string };
