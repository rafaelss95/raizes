import type { ReactNode } from 'react';
import type { Family } from '#source/client/family/family-types';
import { Legend, LegendColumn } from '#source/client/design-system/legend';
import { LegendGlyph, LegendGlyphName } from '#source/client/design-system/legend-glyph';
import { FamilySide, Proof } from '#source/client/family/family-types';
import { pageCopy } from '#source/client/texts/page-texts';

const BRANCH_SEPARATOR = ' / ';

export function LegendColors({ family }: LegendColorsProps): ReactNode {
  const hasIndexedPeople = family.people.some(({ proof }) => proof === Proof.INDEXED);
  return (
    <Legend.Group column={LegendColumn.SYMBOLS} title={pageCopy.legendColorsHeading}>
      <Legend.Row sign={<LegendGlyph name={LegendGlyphName.DOCUMENT} />}>
        {pageCopy.legendDocument}
      </Legend.Row>
      <Legend.Row sign={<LegendGlyph name={LegendGlyphName.MIXED} />}>
        {pageCopy.legendMixed}
      </Legend.Row>
      {hasIndexedPeople ? (
        <Legend.Row sign={<LegendGlyph name={LegendGlyphName.INDEXED} />}>
          {pageCopy.legendIndexed}
        </Legend.Row>
      ) : null}
      <Legend.Row sign={<LegendGlyph name={LegendGlyphName.FAMILY} />}>
        {pageCopy.legendFamily}
      </Legend.Row>
      <Legend.Sides>
        <Legend.Side sign={<LegendGlyph name={LegendGlyphName.FATHER} />}>
          {branchNames(family, FamilySide.FATHER)}
        </Legend.Side>
        <Legend.Side sign={<LegendGlyph name={LegendGlyphName.MOTHER} />}>
          {branchNames(family, FamilySide.MOTHER)}
        </Legend.Side>
      </Legend.Sides>
    </Legend.Group>
  );
}

function branchNames({ branches }: Family, side: FamilySide): string {
  return branches
    .flatMap((branch) => (branch.side === side ? [branch.name] : []))
    .join(BRANCH_SEPARATOR);
}

type LegendColorsProps = { family: Family };
