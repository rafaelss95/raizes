import type { ReactNode } from 'react';
import type { PageState } from '#source/client/design-system/page-state';
import { LoadingPicture, PaperLeaf, RetryDrawing } from '#source/client/design-system/loading';

export function PageLoading({ state, words }: PageLoadingProps): ReactNode {
  return (
    <div
      aria-hidden={words == null ? true : undefined}
      className="loading"
      data-drawing={LoadingPicture.PAPER}
      data-loading={state}
      data-part="loading"
      role={words == null ? undefined : 'status'}
    >
      <PaperLeaf />
      <RetryDrawing />
      {words == null ? null : <Words words={words} />}
    </div>
  );
}

function Words({ words }: WordsProps): ReactNode {
  return (
    <>
      <span className="loading-text">{words.waiting}</span>
      <span className="loading-failure">{words.failure}</span>
      <button
        className="button loading-again"
        data-part="retry"
        onClick={(event) => {
          event.stopPropagation();
          words.onRetry();
        }}
        type="button"
      >
        {words.retryLabel}
      </button>
    </>
  );
}

export type LoadingWords = {
  failure: string;
  onRetry: () => void;
  retryLabel: string;
  waiting: string;
};

type PageLoadingProps = { state: PageState; words?: LoadingWords | undefined };

type WordsProps = { words: LoadingWords };
