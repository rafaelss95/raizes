import type { ReactNode } from 'react';
import { Legend, LegendCorner } from '#source/client/design-system/legend';
import { CrossText } from '#source/client/features/common/cross-text';
import { pageValues } from '#source/client/page/page-values';
import { pageCopy } from '#source/client/texts/page-texts';

const exampleCard = {
  flag: '/tree/flags/minas-gerais.svg',
  initials: pageCopy.legendCardInitials,
  kinship: pageCopy.legendCardKinship,
  name: pageCopy.legendCardName,
  state: 'MG',
  surname: pageCopy.legendCardSurname,
} as const;
const notes = [
  { corner: LegendCorner.BRANCH, text: pageCopy.legendBranchNote, title: pageCopy.legendBranch },
  { corner: LegendCorner.FLAG, text: pageCopy.legendFlagNote, title: pageCopy.legendFlag },
  { corner: LegendCorner.SOURCE, text: pageCopy.legendSourceNote, title: pageCopy.legendSource },
  {
    corner: LegendCorner.DATES,
    text: pageCopy.legendDatesNote,
    title: pageCopy.legendDatesHeading,
  },
] as const;

export function LegendExample(): ReactNode {
  const years = <CrossText text={pageCopy.legendCardYears(pageValues)} />;
  return <Legend.Example card={{ ...exampleCard, years }} notes={notes} />;
}
