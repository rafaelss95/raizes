import type { ReactNode } from 'react';
import { Fragment, use, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { noop } from '#source/client/design-system/noop';
import { WindowBodyContext } from '#source/client/design-system/window-frame';

const AHEAD = '0px 0px 150% 0px';
const PAGE_LENGTH = 40;

export function GrowingList(props: GrowingListProps): ReactNode {
  const [pageCount, setPageCount] = useState(1);
  const drawnRows = useMemo(() => rowsDrawnOnce(props.sections), [props.sections]);
  const rowCount = rowCountOf(props.sections);
  const shownCount =
    props.isComplete === true
      ? rowCount
      : PAGE_LENGTH + (pageCount - 1) * (props.growth ?? PAGE_LENGTH);
  return (
    <>
      {shownSections(props.sections, shownCount).map(({ frame, key, rows }) => (
        <Fragment key={key}>{frame(rows.map((row) => drawnRows.get(row)?.()))}</Fragment>
      ))}
      {shownCount < rowCount ? (
        <ListEnd key={shownCount} onReached={() => setPageCount((count) => count + 1)} />
      ) : null}
    </>
  );
}

function ListEnd(props: ListEndProps): ReactNode {
  const body = use(WindowBodyContext);
  const end = useRef<HTMLDivElement>(null);
  const reach = useEffectEvent(props.onReached);
  useEffect(() => {
    const element = end.current;
    if (element == null) {
      return noop;
    }
    const observer = new IntersectionObserver(
      (appearances) => {
        if (appearances.some(({ isIntersecting }) => isIntersecting)) {
          reach();
        }
      },
      { root: body.current, rootMargin: AHEAD },
    );
    observer.observe(element);
    return (): void => observer.unobserve(element);
  }, [body]);
  return <div data-part="list-end" ref={end} />;
}

function rowCountOf(sections: ReadonlyArray<GrowingSection>): number {
  let count = 0;
  for (const { rows } of sections) {
    count += rows.length;
  }
  return count;
}

function rowsDrawnOnce(
  sections: ReadonlyArray<GrowingSection>,
): ReadonlyMap<GrowingRow, GrowingRow> {
  return new Map(
    sections.flatMap(({ rows }) =>
      rows.map((row) => {
        const drawn: DrawnRow = { node: null };
        return [row, (): ReactNode => (drawn.node ??= row())] as const;
      }),
    ),
  );
}

function shownSections(
  sections: ReadonlyArray<GrowingSection>,
  shownCount: number,
): ReadonlyArray<GrowingSection> {
  let missingCount = shownCount;
  return sections.flatMap((section) => {
    const rows = section.rows.slice(0, missingCount);
    missingCount -= rows.length;
    return rows.length === 0 ? [] : [{ ...section, rows }];
  });
}

type DrawnRow = { node: ReactNode };

type GrowingListProps = {
  growth?: number | undefined;
  isComplete?: boolean | undefined;
  sections: ReadonlyArray<GrowingSection>;
};

type GrowingRow = () => ReactNode;

export type GrowingSection = {
  frame: (rows: ReadonlyArray<ReactNode>) => ReactNode;
  key: string;
  rows: ReadonlyArray<GrowingRow>;
};

type ListEndProps = { onReached: () => void };
