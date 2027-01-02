import type { MouseEvent, ReactNode, RefObject } from 'react';
import '#source/client/design-system/scroll-stage.css';

export function ScrollStage(props: ScrollStageProps): ReactNode {
  const { canvas, children, count, label, onPoint, onScroll, scroller } = props;
  const handlePress = ({ nativeEvent }: MouseEvent): void =>
    onPoint({ x: nativeEvent.offsetX, y: nativeEvent.offsetY });
  return (
    <section
      aria-label={label}
      className="scroll-stage"
      data-part="scroll-stage"
      onScroll={({ currentTarget }) =>
        onScroll(currentTarget.scrollTop / Math.max(currentTarget.clientHeight, 1))
      }
      ref={scroller}
    >
      <div aria-hidden="true" className="scroll-stage-stops">
        {[...Array.from({ length: count }).keys()].map((order) => (
          <div className="scroll-stage-stop" key={order} />
        ))}
      </div>
      <div className="scroll-stage-view">
        <canvas
          aria-hidden="true"
          className="scroll-stage-canvas"
          data-part="scroll-stage-canvas"
          onClick={handlePress}
          ref={canvas}
        />
        <div aria-live="polite" className="scroll-stage-text">
          {children}
        </div>
      </div>
    </section>
  );
}

type ScrollStageProps = {
  canvas: RefObject<HTMLCanvasElement | null>;
  children: ReactNode;
  count: number;
  label: string;
  onPoint: (point: StagePoint) => void;
  onScroll: (position: number) => void;
  scroller: RefObject<HTMLElement | null>;
};

type StagePoint = { x: number; y: number };
