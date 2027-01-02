import type { ReactNode } from 'react';
import { Legend, LegendColumn } from '#source/client/design-system/legend';
import { LegendGlyph, LegendGlyphName } from '#source/client/design-system/legend-glyph';
import { NewcomerBadge, RepeatedBadge } from '#source/client/design-system/tree/card-parts';
import { pageCopy } from '#source/client/texts/page-texts';

const lines = [
  { glyph: LegendGlyphName.COUPLE, text: pageCopy.legendMarried },
  { glyph: LegendGlyphName.UNMARRIED_COUPLE, text: pageCopy.legendUnmarried },
  { glyph: LegendGlyphName.KIN_COUPLE, text: pageCopy.legendKinCouple },
  { glyph: LegendGlyphName.SIBLINGS, text: pageCopy.legendSiblings },
  { glyph: LegendGlyphName.TWINS, text: pageCopy.legendTwins },
  { glyph: LegendGlyphName.SOLID_LINE, text: pageCopy.legendSolidLine },
  { glyph: LegendGlyphName.LONG_DASHES, text: pageCopy.legendVeryProbable },
  { glyph: LegendGlyphName.SHORT_DASHES, text: pageCopy.legendProbable },
] as const;

export function LegendKinship({ isGuest }: LegendKinshipProps): ReactNode {
  return (
    <Legend.Group column={LegendColumn.SYMBOLS} title={pageCopy.kinship}>
      {lines.map(({ glyph, text }) => (
        <Legend.Row key={glyph} sign={<LegendGlyph name={glyph} />}>
          {text}
        </Legend.Row>
      ))}
      <Legend.Explanation>{pageCopy.legendCardEdge}</Legend.Explanation>
      <Legend.Row sign={<LegendGlyph name={LegendGlyphName.FILIATIONS} />}>
        {pageCopy.legendNaturalChild}
      </Legend.Row>
      <Legend.Row
        sign={<RepeatedBadge>{pageCopy.legendRepeatedSample}</RepeatedBadge>}
        spokenSign={pageCopy.legendRepeatedSample}
      >
        {pageCopy.legendRepeated}
      </Legend.Row>
      {isGuest ? null : (
        <Legend.Row
          sign={<NewcomerBadge>{pageCopy.legendNewcomerSample}</NewcomerBadge>}
          spokenSign={pageCopy.legendNewcomerSample}
        >
          {pageCopy.legendNewcomer}
        </Legend.Row>
      )}
      <Legend.Explanation>{pageCopy.legendLink}</Legend.Explanation>
    </Legend.Group>
  );
}

type LegendKinshipProps = { isGuest: boolean };
