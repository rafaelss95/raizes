import type { PointerEvent, ReactNode } from 'react';
import { Branch, BranchLook } from '#source/client/design-system/loading';
import { LockedSeal } from '#source/client/design-system/lock-drawing';

export function ReaderTable(props: ReaderTableProps): ReactNode {
  return (
    <div className="table">
      <canvas
        aria-label={props.label}
        className="document-canvas"
        data-part="document-canvas"
        onPointerLeave={() => props.onPoint(null)}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse') {
            props.onPoint(pointedPlace(event));
          }
        }}
        ref={props.onReady}
        role="img"
      />
      <div className="document-wait">
        <Branch look={BranchLook.SCENE} />
        <svg aria-hidden="true" className="missing-picture" viewBox="0 0 24 24">
          <use href="#missing-picture-shape" />
        </svg>
        <output className="document-status" data-part="document-status">
          {props.status}
        </output>
      </div>
      {props.children}
    </div>
  );
}

export function LockedScene(): ReactNode {
  return (
    <div aria-hidden="true" className="locked-scene">
      <svg className="locked-page" viewBox="0 0 120 160">
        <use href="#locked-page-drawing" />
      </svg>
      <LockedSeal />
    </div>
  );
}

function pointedPlace({ buttons, nativeEvent }: PointerEvent): PointedPlace | null {
  return buttons === 0 ? { x: nativeEvent.offsetX, y: nativeEvent.offsetY } : null;
}

type PointedPlace = { x: number; y: number };

type ReaderTableProps = {
  children: ReactNode;
  label: string;
  onPoint: (point: PointedPlace | null) => void;
  onReady: (canvas: HTMLCanvasElement) => () => void;
  status: string | null;
};
