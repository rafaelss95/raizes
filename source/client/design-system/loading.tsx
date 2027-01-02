import type { ReactNode } from 'react';
import { LineDrawing } from '#source/client/design-system/line-drawing';
import { loadingLeaves, loadingTones } from '#source/client/design-system/loading-leaves';

export enum LoadingPicture {
  BRANCH = 'branch',
  PAPER = 'paper',
}

export enum BranchLook {
  SCENE = 'loading-branch',
  USUAL = 'loading-drawing',
}

const RETRY_PATH = 'M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500';
const pictures = {
  [LoadingPicture.BRANCH]: Branch,
  [LoadingPicture.PAPER]: PaperLeaf,
} satisfies Record<LoadingPicture, (props: BranchProps) => ReactNode>;

export function Loading(props: LoadingProps): ReactNode {
  const { failure, picture = LoadingPicture.BRANCH, text } = props;
  const Picture = pictures[picture];
  const hasWords = failure != null || text != null;
  return (
    <div
      aria-hidden={hasWords ? undefined : true}
      className="loading"
      data-drawing={picture}
      data-loading={failure == null ? 'loading' : 'failed'}
      data-part="loading"
      role={hasWords ? 'status' : undefined}
    >
      <Picture />
      {text == null ? null : <span className="loading-text">{text}</span>}
      {failure == null ? null : <Failure failure={failure} />}
    </div>
  );
}

export function WaitingArea(props: LoadingProps): ReactNode {
  return (
    <div className="waiting">
      <Loading failure={props.failure} picture={props.picture} text={props.text} />
    </div>
  );
}

export function Branch({ look = BranchLook.USUAL }: BranchProps): ReactNode {
  return (
    <svg aria-hidden="true" className={look} viewBox="0 0 240 180">
      <path className="branch-stem" d="M14 132C70 122 120 58 214 52" pathLength="1" />
      {loadingLeaves.map(({ place, shape }, index) => (
        <g key={place} transform={place}>
          <g
            className="branch-leaf"
            data-tone={loadingTones[index % loadingTones.length]}
            data-turn={index + 1}
          >
            <g transform={shape}>
              <use href="#leaf-shape" />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}

function Failure(props: FailureProps): ReactNode {
  return (
    <>
      <RetryDrawing />
      <span className="loading-failure">{props.failure.text}</span>
      <button
        className="button loading-again"
        data-part="retry"
        onClick={() => props.failure.onRetry()}
        type="button"
      >
        {props.failure.retryLabel}
      </button>
    </>
  );
}

export function PaperLeaf(): ReactNode {
  return (
    <svg aria-hidden="true" className="loading-leaf" viewBox="0 -6 16 12">
      <use href="#leaf-shape" />
    </svg>
  );
}

export function RetryDrawing(): ReactNode {
  return <LineDrawing className="loading-retry" path={RETRY_PATH} />;
}

type BranchProps = { look?: BranchLook };

type FailureProps = { failure: LoadingFailure };

type LoadingFailure = { onRetry: () => void; retryLabel: string; text: string };

type LoadingProps = {
  failure?: LoadingFailure | undefined;
  picture?: LoadingPicture | undefined;
  text?: string | undefined;
};
