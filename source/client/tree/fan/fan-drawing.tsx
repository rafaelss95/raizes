import type { ReactNode } from 'react';
import type { FanSector } from '#source/client/tree/fan/fan-geometry';
import type { FanLayout } from '#source/client/views/fan-layout';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { isKeptByFilters, isMatch, isTreeSearched } from '#source/client/controls/tree-matches';
import {
  FanFrame,
  FanPlace,
  FanPerson,
  FanSliceFrame,
  FanSlot,
  FanTitle,
  FanWords,
  HalfDisc,
  RingEdge,
  RingPiece,
  SliceState,
} from '#source/client/design-system/tree/fan-shapes';
import { shortCardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { kinshipLabel } from '#source/client/family/kinship';
import { weakLevelBetween } from '#source/client/family/link-level';
import { weakLinkWords } from '#source/client/family/link-words';
import { firstName } from '#source/client/family/names';
import { inRem } from '#source/client/page/text-scale';
import { viewCopy } from '#source/client/texts/view-texts';
import {
  grandparentColor,
  parentColor,
  ringOpacity,
  textColor,
} from '#source/client/tree/fan/fan-colors';
import { LAST_CURVED_RING, pointAt } from '#source/client/tree/fan/fan-geometry';
import { CurvedText, StraightText, WrittenText } from '#source/client/tree/fan/fan-text';
import { fanDashes } from '#source/client/tree/level-dashes';
import { originOf } from '#source/client/tree/transform-origin';

const EDGE_GAP_IN_PIXELS = 3;

export function FanDrawing({ layout, litIds, selectedId }: FanDrawingProps): ReactNode {
  const { sectors, worldHeight, worldWidth } = layout;
  const isSelected = ({ id }: FanSector): boolean => id != null && id === selectedId;
  const sliceOf = (sector: FanSector): ReactNode => (
    <FanSlice
      isDimmed={!quartersOf(sector).some((index) => isQuarterLit(layout, litIds, index))}
      isSelected={isSelected(sector)}
      key={`${sector.ring} ${sector.index}`}
      layout={layout}
      sector={sector}
    />
  );
  return (
    <FanFrame
      height={inRem(worldHeight)}
      size={`${worldWidth} ${worldHeight}`}
      width={inRem(worldWidth)}
    >
      {sectors.flatMap((sector) => (isSelected(sector) ? [] : [sliceOf(sector)]))}
      <RootSector isSelected={selectedId === viewState.rootId} key="root" layout={layout} />
      {sectors.flatMap((sector) => (isSelected(sector) ? [sliceOf(sector)] : []))}
    </FanFrame>
  );
}

function EmptySector({ layout, sector }: SectorProps): ReactNode {
  const { childId, index, x, y } = sector;
  const shape = <SectorShape layout={layout} opacity={0.08} sector={sector} />;
  if (childId == null || arcLength(layout, sector) <= 14) {
    return shape;
  }
  const parent = index % 2 === 0 ? viewCopy.father : viewCopy.mother;
  return (
    <FanSlot label={viewCopy.unknownParent(parent, personOf(childId).name)} name={childId}>
      {shape}
      <FanPlace place={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
        <WrittenText fill="var(--text-faint)" line="?" size={14} weight={600} y={5} />
      </FanPlace>
    </FanSlot>
  );
}

function FanSlice({ isDimmed, isSelected, layout, sector }: FanSliceProps): ReactNode {
  const { id, index, ring, startAngle } = sector;
  const angle = ((startAngle - layout.startAngle) * 180) / Math.PI;
  const isKept = id == null ? !isTreeSearched() : isKeptByFilters(id);
  return (
    <FanSliceFrame
      angle={angle.toFixed(1)}
      index={index}
      origin={originOf(layout.center)}
      quarters={quartersOf(sector).join(' ')}
      ring={ring}
      states={[
        isDimmed ? [SliceState.DIMMED] : [],
        isKept ? [] : [SliceState.LEFT_OUT],
        isKept && id != null && !isMatch(id) ? [SliceState.ON_THE_WAY] : [],
      ].flat()}
    >
      {id == null ? (
        <EmptySector layout={layout} sector={sector} />
      ) : (
        <PersonSector id={id} isSelected={isSelected} layout={layout} sector={sector} />
      )}
      <WeakLink layout={layout} sector={sector} />
    </FanSliceFrame>
  );
}

function PersonSector({ id, isSelected, layout, sector }: PersonSectorProps): ReactNode {
  const person = personOf(id);
  const opacity = ringOpacity(sector.ring);
  const label = [person.name, kinshipLabel(viewState.rootId, id), weakLinkWords(id) ?? []]
    .flat()
    .join(', ');
  const text = {
    arc: arcLength(layout, sector),
    fill: textColor(opacity),
    layout,
    name: firstWord(id),
    sector,
    years: shortCardYears(person),
  };
  return (
    <FanPerson id={id} isSelected={isSelected} label={label}>
      <SectorShape layout={layout} opacity={opacity} sector={sector} />
      <FanTitle>{person.name}</FanTitle>
      {sector.ring <= LAST_CURVED_RING ? <CurvedText look={text} /> : <StraightText look={text} />}
    </FanPerson>
  );
}

function RootSector({ isSelected, layout }: RootSectorProps): ReactNode {
  const { rootId } = viewState;
  const { center, isUpright, positions, radii } = layout;
  const { x, y } = center;
  const [coreRadius = 0] = radii;
  const inner = coreRadius - 1;
  const halfDisc = isUpright
    ? `M ${x} ${y - inner} A ${inner} ${inner} 0 0 1 ${x} ${y + inner} Z`
    : `M ${x - inner} ${y} A ${inner} ${inner} 0 0 1 ${x + inner} ${y} Z`;
  const label = isViewer(rootId) ? viewCopy.viewer : firstWord(rootId);
  const position = positions.get(rootId) ?? center;
  return (
    <FanPerson id={rootId} isSelected={isSelected} label={personOf(rootId).name}>
      <HalfDisc path={halfDisc} />
      <FanWords
        ink="var(--background)"
        size={Math.min(14, (inner * (isUpright ? 0.82 : 1.5)) / (label.length * 0.6))}
        weight={600}
        x={position.x - (isUpright ? 3 : 0)}
        y={position.y + 5}
      >
        {label}
      </FanWords>
    </FanPerson>
  );
}

function SectorShape({ layout, opacity, sector }: SectorShapeProps): ReactNode {
  const { endAngle, index, ring, startAngle } = sector;
  const inner = layout.radii[ring - 1] ?? 0;
  const outer = layout.radii[ring] ?? 0;
  const start = cornerAt(layout, inner, startAngle);
  const outerSize = outer.toFixed(1);
  const innerSize = inner.toFixed(1);
  const outerArc = `L ${cornerAt(layout, outer, startAngle)} A ${outerSize} ${outerSize} 0 0 1 ${cornerAt(layout, outer, endAngle)}`;
  const innerArc = `L ${cornerAt(layout, inner, endAngle)} A ${innerSize} ${innerSize} 0 0 0 ${start}`;
  return (
    <RingPiece
      ink={ring === 1 ? parentColor(index) : grandparentColor(quarterOf(sector))}
      opacity={opacity}
      path={`M ${start} ${outerArc} ${innerArc} Z`}
    />
  );
}

function WeakLink({ layout, sector }: SectorProps): ReactNode {
  const { childId, endAngle, id, ring, startAngle } = sector;
  const level = id == null || childId == null ? null : weakLevelBetween(id, childId);
  if (level == null) {
    return null;
  }
  const distance = (layout.radii[ring - 1] ?? 0) + EDGE_GAP_IN_PIXELS;
  const size = distance.toFixed(1);
  return (
    <RingEdge
      dashes={fanDashes[level]}
      path={`M ${cornerAt(layout, distance, startAngle)} A ${size} ${size} 0 0 1 ${cornerAt(layout, distance, endAngle)}`}
    />
  );
}

function arcLength({ radii }: FanLayout, { endAngle, ring, startAngle }: FanSector): number {
  return ((endAngle - startAngle) * ((radii[ring - 1] ?? 0) + (radii[ring] ?? 0))) / 2;
}

function cornerAt(layout: FanLayout, distance: number, angle: number): string {
  const { x, y } = pointAt(layout, distance, angle);
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

function firstWord(id: string): string {
  return firstName(id).split(' ').at(0) ?? '';
}

function isQuarterLit(
  { grandparents }: FanLayout,
  litIds: ReadonlySet<string> | null,
  quarter: number,
): boolean {
  const id = grandparents[quarter];
  return litIds == null || (id != null && litIds.has(id));
}

function quarterOf({ count, index }: FanSector): number {
  return Math.floor(index / (count / 4));
}

function quartersOf(sector: FanSector): ReadonlyArray<number> {
  const { index, ring } = sector;
  return ring === 1 ? [index * 2, index * 2 + 1] : [quarterOf(sector)];
}

type FanDrawingProps = {
  layout: FanLayout;
  litIds: ReadonlySet<string> | null;
  selectedId: string | null;
};

type FanSliceProps = SectorProps & Selection & SliceLight;

type PersonPlace = { id: string };

type PersonSectorProps = PersonPlace & SectorProps & Selection;

type RootSectorProps = Pick<SectorProps, 'layout'> & Selection;

type SectorProps = { layout: FanLayout; sector: FanSector };

type SectorShade = { opacity: number };

type SectorShapeProps = SectorProps & SectorShade;

type Selection = { isSelected: boolean };

type SliceLight = { isDimmed: boolean };
