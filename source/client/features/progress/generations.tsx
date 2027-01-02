import type { ReactNode } from 'react';
import type { BarSegment } from '#source/client/design-system/segment-bar';
import type { GenerationProof, PlaceCounts } from '#source/client/family/ancestor-proof';
import type { ProofPart } from '#source/client/progress/progress-facts';
import { MeterList, MeterSide } from '#source/client/design-system/meter-list';
import { SegmentFill, SegmentLegend } from '#source/client/design-system/segment-bar';
import { FamilySide } from '#source/client/family/family-types';
import { countText, partsIn } from '#source/client/progress/progress-facts';
import { progressTexts } from '#source/client/texts/progress-texts';

const fills = {
  document: SegmentFill.SOLID,
  family: SegmentFill.SOFT,
  probable: SegmentFill.HATCHED,
  reserved: SegmentFill.MUTED,
  unknown: SegmentFill.EMPTY,
  veryProbable: SegmentFill.DASHED,
} satisfies Record<ProofPart, SegmentFill>;
const meterSides = {
  [FamilySide.FATHER]: MeterSide.FIRST,
  [FamilySide.MOTHER]: MeterSide.SECOND,
} satisfies Record<FamilySide, MeterSide>;
const sides = [FamilySide.FATHER, FamilySide.MOTHER] as const;

export function Generations({ chosenDistance, generations }: GenerationsProps): ReactNode {
  const legendItems = partsIn(generations.map(({ all }) => all)).map((part) => ({
    fill: fills[part],
    text: progressTexts[part],
  }));
  return (
    <>
      <SegmentLegend items={legendItems} label={progressTexts.legend} />
      <MeterList.Root>
        {generations.map((generation) => (
          <MeterList.Item
            count={countText(generation.all)}
            isChosen={generation.distance === chosenDistance}
            key={generation.distance}
            title={progressTexts.generation(generation.distance)}
          >
            {sides.map((side) => (
              <SideMeter counts={generation[side]} key={side} side={side} />
            ))}
          </MeterList.Item>
        ))}
      </MeterList.Root>
    </>
  );
}

function SideMeter({ counts, side }: SideMeterProps): ReactNode {
  const { document, probable, reserved, total, veryProbable } = counts;
  const unproven = probable + veryProbable;
  return (
    <MeterList.Half
      label={progressTexts.sideShort[side]}
      note={unproven === 0 ? null : progressTexts.unprovenCount(unproven)}
      segments={segmentsOf(counts)}
      side={meterSides[side]}
      text={reserved > 0 ? progressTexts.reservedCount : progressTexts.counted(document, total)}
    />
  );
}

function segmentsOf(counts: PlaceCounts): ReadonlyArray<BarSegment> {
  return partsIn([counts]).map((part) => ({ count: counts[part], fill: fills[part] }));
}

type GenerationsProps = {
  chosenDistance: number | null;
  generations: ReadonlyArray<GenerationProof>;
};

type SideMeterProps = { counts: PlaceCounts; side: FamilySide };
