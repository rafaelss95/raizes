import type { ReactNode } from 'react';
import { memo, useMemo } from 'react';
import type { RootStretch } from '#source/client/design-system/timeline/timeline-root';
import type { MovingNumber } from '#source/client/design-system/use-number';
import type { GrownRoot } from '#source/client/scenes/timeline/root-drawing';
import type { TimelineYear } from '#source/client/scenes/timeline/timeline-years';
import { WindowName } from '#source/client/app/open-windows';
import { useOpenWindows } from '#source/client/app/use-page-state';
import { GrowingList } from '#source/client/design-system/growing-list';
import { MarkShape, TimelineRoot } from '#source/client/design-system/timeline/timeline-root';
import { TimelineTree } from '#source/client/design-system/timeline/timeline-tree';
import {
  TimelineFocus,
  TimelineScroll,
  TimelineTop,
  TimelineWindow,
} from '#source/client/design-system/timeline/timeline-window';
import { useSeen } from '#source/client/design-system/use-number';
import { FamilySide } from '#source/client/family/family-types';
import { timelineSections } from '#source/client/features/timeline/timeline-list';
import { useTimelineRoot } from '#source/client/features/timeline/use-timeline-root';
import { YEARS_IN_STRETCH } from '#source/client/scenes/timeline/root-drawing';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { pageShape } from '#source/client/scenes/timeline/timeline-measures';
import { timelineYearList } from '#source/client/scenes/timeline/timeline-years';
import { treeShapes } from '#source/client/scenes/timeline/tree-shapes';
import { commonTexts } from '#source/client/texts/common-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { treeInks } from '#source/client/tree/tree-ink';

const markShapes = {
  [FactKind.BAPTISM]: MarkShape.DROP,
  [FactKind.BIRTH]: MarkShape.LEAF,
  [FactKind.DEATH]: MarkShape.RING,
  [FactKind.MARRIAGE]: MarkShape.LINKS,
} satisfies Record<FactKind, MarkShape>;
const sideColors = new Map<string, string>([
  [FamilySide.FATHER, 'var(--father-side)'],
  [FamilySide.MOTHER, 'var(--mother-side)'],
]);
const StillList = memo(GrowingList);
const StillTree = memo(Tree);

export function TimelineScreen(): ReactNode {
  const isCovered = useOpenWindows().has(WindowName.DOCUMENT);
  return (
    <TimelineWindow focus={isCovered ? TimelineFocus.FREE : TimelineFocus.HELD}>
      <Timeline />
    </TimelineWindow>
  );
}

function Timeline(): ReactNode {
  const { undatedCount, years } = useMemo(() => timelineYearList(), []);
  const line = useTimelineRoot(years);
  const { onGrow, root, width } = line;
  const stretches = useMemo(() => rootStretches(root), [root]);
  const sections = useMemo(
    () => timelineSections(years, undatedCount, onGrow),
    [onGrow, undatedCount, years],
  );
  return (
    <>
      <Top currentYear={line.currentYear} years={years} />
      <TimelineScroll onScroll={line.handleScroll} page={line.page} scroll={line.scroll}>
        {width === 0 ? null : (
          <>
            <TimelineRoot
              ink={treeInks.limb}
              stretches={stretches}
              visibleUntil={line.visibleUntil}
              width={width}
            />
            <StillTree width={width} />
            <StillList growth={YEARS_IN_STRETCH} sections={sections} />
          </>
        )}
      </TimelineScroll>
    </>
  );
}

function Top({ currentYear, years }: TopProps): ReactNode {
  const year = useSeen(currentYear, (index) => String(years[index]?.year ?? ''));
  return <TimelineTop closeLabel={commonTexts.close} title={pageCopy.timeline} year={year} />;
}

function Tree({ width }: TreeProps): ReactNode {
  const { ground, space, treeHeight } = pageShape(width);
  const tree = useMemo(() => treeShapes(width, ground, treeHeight), [ground, treeHeight, width]);
  return <TimelineTree space={space} tree={tree} />;
}

function rootStretches({ stretches }: GrownRoot): ReadonlyArray<RootStretch> {
  return stretches.map(({ height, marks, path, top }) => ({
    height,
    marks: marks.map(({ kind, side, x, y }) => ({
      color: sideColors.get(side) ?? 'var(--text)',
      shape: markShapes[kind],
      x,
      y,
    })),
    path,
    top,
  }));
}

type TopProps = { currentYear: MovingNumber; years: ReadonlyArray<TimelineYear> };

type TreeProps = { width: number };
