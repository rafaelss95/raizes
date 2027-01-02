import type { PointerEvent, ReactNode } from 'react';
import { Branch, BranchLook } from '#source/client/design-system/loading';
import { LockedSeal } from '#source/client/design-system/lock-drawing';
import { SceneIconButton, SceneIconButtonLook } from '#source/client/design-system/scene-button';
import { SceneShape } from '#source/client/design-system/scene-icon';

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

export function SheetTurns({ next, place, previous }: SheetTurnsProps): ReactNode {
  const { onPress: onNext } = next;
  const { onPress: onPrevious } = previous;
  return (
    <div className="document-sheets" data-part="sheet-turns">
      <SceneIconButton
        isDisabled={previous.isDisabled}
        label={previous.label}
        look={SceneIconButtonLook.SHEET_TURN}
        onPress={onPrevious}
        part="previous-sheet"
        shape={SceneShape.BACK}
      />
      <span aria-live="polite" data-part="sheet-place">
        {place}
      </span>
      <SceneIconButton
        isDisabled={next.isDisabled}
        label={next.label}
        look={SceneIconButtonLook.SHEET_TURN}
        onPress={onNext}
        part="next-sheet"
        shape={SceneShape.FORWARD}
      />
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

type SheetTurn = { isDisabled: boolean; label: string; onPress: () => void };

type SheetTurnsProps = { next: SheetTurn; place: string; previous: SheetTurn };
