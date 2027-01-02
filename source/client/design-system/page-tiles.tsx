import type { ReactNode } from 'react';
import { canvas as MovingCanvas } from 'motion/react-m';
import { useAnimate } from 'motion/react-mini';
import { useLayoutEffect, useRef } from 'react';
import type { AreaMarker } from '#source/client/design-system/area-map';
import type { Draw } from '#source/client/design-system/drawing';
import type { PageMove } from '#source/client/design-system/page-flight';
import type { PageState } from '#source/client/design-system/page-state';
import { Drawing } from '#source/client/design-system/drawing';
import { useFocusOnReturn } from '#source/client/design-system/focus';
import { PageFlight } from '#source/client/design-system/page-flight';
import { PageLoading } from '#source/client/design-system/page-loading';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';
import '#source/client/design-system/page-tiles.css';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const LINE_WIDTH_IN_PIXELS = 100;
const shownCover = { opacity: 1 };
const startingCover = { opacity: 0 };

function Cover({ draw, fade }: PageCoverProps): ReactNode {
  const canvas = useRef<HTMLCanvasElement>(null);
  const isStill = useMotionReduced();
  useLayoutEffect(() => {
    if (canvas.current != null) {
      draw(canvas.current);
    }
  }, [draw]);
  return (
    <MovingCanvas
      animate={shownCover}
      className="page-tile-cover page-tile-sheet"
      data-part="page-cover"
      initial={isStill ? false : startingCover}
      ref={canvas}
      transition={{ duration: fade, ease: 'linear' }}
    />
  );
}

function Label(props: PageLabelProps): ReactNode {
  const { width, x, y } = props.place ?? { width: 0, x: 0, y: 0 };
  const isShown = props.place != null;
  const label = useStyleProperties<HTMLDivElement>(
    isShown ? { transform: `translate(${String(x)}px, ${String(y)}px)` } : {},
  );
  const line = useStyleProperties<HTMLElement>(
    isShown ? { transform: `scaleX(${String(width / LINE_WIDTH_IN_PIXELS)})` } : {},
  );
  return (
    <div
      aria-hidden="true"
      className="part-label"
      data-part="part-label"
      data-shown={isShown}
      ref={label}
    >
      <i className="part-label-line" ref={line} />
      <span className="part-label-name">{props.name}</span>
      <Words className="part-label-count" tag={WordsTag.NOTE}>
        {props.count}
      </Words>
    </div>
  );
}

function Root(props: PageTilesProps): ReactNode {
  return (
    <div className="page-tiles" ref={props.area}>
      {props.children}
    </div>
  );
}

function Tile(props: PageTileProps): ReactNode {
  const { area, isAway, move, name, onArrive } = props;
  const { height, width } = props.size;
  const layer = move?.layer ?? null;
  const [page, animate] = useAnimate<HTMLButtonElement>();
  const sheet = useRef<HTMLCanvasElement>(null);
  const flight = useRef(new PageFlight());
  const isStill = useMotionReduced();
  useLayoutEffect(() => {
    if (move != null && sheet.current != null) {
      flight.current.fly(move, {
        animate,
        isStill,
        onArrive: () => onArrive(name),
        page: page.current,
        sheet: sheet.current,
      });
    }
  }, [animate, isStill, move, name, onArrive, page]);
  useLayoutEffect(
    () => flight.current.place(page.current, { height, layer, width }),
    [height, layer, page, width],
  );
  useLayoutEffect(() => {
    area(page.current);
    return (): void => area(null);
  }, [area, page]);
  useFocusOnReturn(page, isAway);
  return (
    <button
      aria-label={props.label}
      className="page-tile"
      data-left={props.isLeft}
      data-part="page-tile"
      data-pile={props.isPile}
      disabled={props.isLocked}
      onClick={() => props.onPress(name)}
      ref={page}
      type="button"
    >
      <Drawing className="page-tile-sheet" draw={props.draw} ref={sheet} />
      <PageLoading state={props.state} />
      {props.children}
    </button>
  );
}

export const PageTiles = { Cover, Label, Root, Tile };

type LabelPlace = { width: number; x: number; y: number };

type PageCoverProps = { draw: Draw; fade: number };

type PageLabelProps = { count: string; name: string; place: LabelPlace | null };

type PageSize = { height: number; width: number };

type PageTileContent = { children?: ReactNode; draw: Draw | null; label: string; state: PageState };

type PageTileLook = { isAway: boolean; isLeft: boolean; isLocked: boolean; isPile: boolean };

type PageTilePlace = {
  area: AreaMarker;
  move: PageMove | null;
  name: string;
  onArrive: (name: string) => void;
  onPress: (name: string) => void;
  size: PageSize;
};

type PageTileProps = PageTileContent & PageTileLook & PageTilePlace;

type PageTilesProps = { area: AreaMarker; children: ReactNode };
