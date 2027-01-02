import type { ReactNode } from 'react';
import { Legend, LegendCorner } from '#source/client/design-system/legend';
import { CrossText } from '#source/client/features/common/cross-text';
import { pageValues } from '#source/client/page/page-values';
import { Country } from '#source/client/texts/origin-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { flagPicture } from '#source/client/tree/card-flag';

const exampleOrigin = { country: Country.BRAZIL, isProbable: false, state: 'MG' } as const;
const exampleCard = {
  flag: flagPicture(exampleOrigin),
  initials: pageCopy.legendCardInitials,
  kinship: pageCopy.legendCardKinship,
  name: pageCopy.legendCardName,
  state: exampleOrigin.state,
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
