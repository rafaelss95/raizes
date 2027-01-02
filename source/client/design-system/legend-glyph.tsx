import type { ReactNode } from 'react';
import { LevelLine, LineDash } from '#source/client/design-system/level-line';

export enum LegendGlyphName {
  COUPLE = 'couple',
  DOCUMENT = 'document',
  FAMILY = 'family',
  FATHER = 'father',
  FILIATIONS = 'filiations',
  INDEXED = 'indexed',
  KIN_COUPLE = 'kin-couple',
  LONG_DASHES = 'long-dashes',
  MIXED = 'mixed',
  MOTHER = 'mother',
  SHORT_DASHES = 'short-dashes',
  SIBLINGS = 'siblings',
  SOLID_LINE = 'solid-line',
  TWINS = 'twins',
  UNMARRIED_COUPLE = 'unmarried-couple',
}

const glyphs = {
  [LegendGlyphName.COUPLE]: (
    <svg aria-hidden="true" className="legend-couple legend-married" viewBox="2.600 6 18.800 12">
      <circle cx="8.500" cy="12" r="5" />
      <circle cx="15.500" cy="12" r="5" />
    </svg>
  ),
  [LegendGlyphName.DOCUMENT]: <span className="dot proof-dot-document" />,
  [LegendGlyphName.FAMILY]: <span className="dot proof-dot-family" />,
  [LegendGlyphName.FATHER]: <span className="dot side-dot-father" />,
  [LegendGlyphName.FILIATIONS]: (
    <span className="legend-filiations">
      <span className="filiation-mark" data-filiation="natural" />
      <span className="filiation-mark" data-filiation="disputed" />
    </span>
  ),
  [LegendGlyphName.INDEXED]: <span className="dot proof-dot-indexed" />,
  [LegendGlyphName.KIN_COUPLE]: (
    <svg aria-hidden="true" className="legend-kin" viewBox="0 0 24 16">
      <path d="M2 5.500h20M2 10.500h20" />
    </svg>
  ),
  [LegendGlyphName.LONG_DASHES]: (
    <LevelGlyph level={LineDash.LONG} line={<LevelLine dash={LineDash.LONG} />} />
  ),
  [LegendGlyphName.MIXED]: <span className="fact-dot mixed" />,
  [LegendGlyphName.MOTHER]: <span className="dot side-dot-mother" />,
  [LegendGlyphName.SHORT_DASHES]: (
    <LevelGlyph level={LineDash.SHORT} line={<LevelLine dash={LineDash.SHORT} />} />
  ),
  [LegendGlyphName.SIBLINGS]: (
    <svg aria-hidden="true" className="legend-siblings" viewBox="0 0 24 16">
      <path d="M2 15V7q0-4 4-4h12q4 0 4 4v8M12 3v12" />
    </svg>
  ),
  [LegendGlyphName.SOLID_LINE]: (
    <LevelGlyph level={LineDash.NONE} line={<span className="solid-line" />} />
  ),
  [LegendGlyphName.TWINS]: (
    <svg aria-hidden="true" className="legend-siblings" viewBox="0 0 24 16">
      <path d="M12 1v3L3 15M12 4l9 11" />
    </svg>
  ),
  [LegendGlyphName.UNMARRIED_COUPLE]: (
    <svg aria-hidden="true" className="legend-couple" viewBox="4 6 16 12">
      <path d="M4 12h16" strokeWidth="3" />
    </svg>
  ),
} as const satisfies Record<LegendGlyphName, ReactNode>;

export function LegendGlyph({ name }: LegendGlyphProps): ReactNode {
  return glyphs[name];
}

function LevelGlyph({ level, line }: LevelGlyphProps): ReactNode {
  return (
    <span className="legend-level">
      {line}
      <span className="level-card" data-level={level} />
    </span>
  );
}

type LegendGlyphProps = { name: LegendGlyphName };

type LevelGlyphProps = { level: LineDash; line: ReactNode };
