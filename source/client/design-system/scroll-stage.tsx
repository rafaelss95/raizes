import type { MouseEvent, ReactNode, RefObject } from 'react';
import '#source/client/design-system/scroll-stage.css';

export enum StagePace {
  PAGES = 'pages',
  STEPS = 'steps',
}

const paceClasses = {
  [StagePace.PAGES]: 'scroll-stage scroll-stage-paged',
  [StagePace.STEPS]: 'scroll-stage',
} satisfies Record<StagePace, string>;
const stopClasses = {
  [StagePace.PAGES]: 'scroll-stage-stop',
  [StagePace.STEPS]: 'scroll-stage-step',
} satisfies Record<StagePace, string>;
const voices = { [StagePace.PAGES]: 'polite', [StagePace.STEPS]: 'off' } as const satisfies Record<
  StagePace,
  string
>;

export function ScrollStage(props: ScrollStageProps): ReactNode {
  const { canvas, children, count, label, onPoint, onScroll, pace, scroller } = props;
  const handlePress = ({ nativeEvent }: MouseEvent): void =>
    onPoint({ x: nativeEvent.offsetX, y: nativeEvent.offsetY });
  return (
    <section
      aria-label={label}
      className={paceClasses[pace]}
      data-part="scroll-stage"
      onScroll={({ currentTarget: { clientHeight, scrollHeight, scrollTop } }) =>
        onScroll(scrollTop / Math.max(scrollHeight - clientHeight, 1))
      }
      ref={scroller}
    >
      <div aria-hidden="true" className="scroll-stage-stops">
        {[...Array.from({ length: count }).keys()].map((order) => (
          <div className={stopClasses[pace]} key={order} />
        ))}
        <div className="scroll-stage-stop" />
      </div>
      <div className="scroll-stage-view">
        <canvas
          aria-hidden="true"
          className="scroll-stage-canvas"
          data-part="scroll-stage-canvas"
          onClick={handlePress}
          ref={canvas}
        />
        <div aria-live={voices[pace]} className="scroll-stage-text">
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
  onScroll: (share: number) => void;
  pace: StagePace;
  scroller: RefObject<HTMLElement | null>;
};

type StagePoint = { x: number; y: number };
