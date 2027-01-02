export enum ComparedSite {
  FAMILY_SEARCH = 'family-search',
  MY_HERITAGE = 'my-heritage',
  RAIZES = 'raizes',
}

export enum SiteAnswer {
  ABSENT = 'absent',
  PARTLY = 'partly',
  YES = 'yes',
}

export const comparedSites = [
  ComparedSite.RAIZES,
  ComparedSite.FAMILY_SEARCH,
  ComparedSite.MY_HERITAGE,
] as const;
export const otherSites: OtherSites = {
  billionNameCount: 13,
  billionRecordCount: 40,
  checkedOn: '02/01/2027',
  freePersonCount: 250,
};
export const otherSiteSources = [
  { address: 'https://www.familysearch.org/en/about/is-it-really-free/', name: 'FamilySearch' },
  {
    address: 'https://www.myheritage.com/help/en/articles/12852341-is-myheritage-free',
    name: 'MyHeritage',
  },
] as const;

export type OtherSites = {
  billionNameCount: number;
  billionRecordCount: number;
  checkedOn: string;
  freePersonCount: number;
};
