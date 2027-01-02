import type { ReactNode } from 'react';
import { canvas as MovingCanvas } from 'motion/react-m';
import type { Draw } from '#source/client/design-system/drawing';
import type { LoadingWords } from '#source/client/design-system/page-loading';
import type { PaintPage } from '#source/client/design-system/painted-page';
import { Drawing } from '#source/client/design-system/drawing';
import { PageLoading } from '#source/client/design-system/page-loading';
import { PageState } from '#source/client/design-system/page-state';
import { usePaintedPage } from '#source/client/design-system/painted-page';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const arrival = { duration: 0.22, ease: 'linear' } as const;
const atOnce = { duration: 0 };

export function PageSlide({ isNear, page, words }: PageSlideProps): ReactNode {
  const isStill = useMotionReduced();
  const { canvas, retry, state: large } = usePaintedPage(page.paint, isNear);
  const isLarge = large === PageState.READY;
  const isSmallShown = large === PageState.LOADING && page.isReady;
  return (
    <div className="page-viewer-slide" data-part="page-slide">
      <div className="page-viewer-paper">
        <Drawing className="page-viewer-picture" draw={page.draw} />
        <MovingCanvas
          animate={{ opacity: isLarge ? 1 : 0 }}
          className="page-viewer-picture"
          data-part="large-page"
          data-ready={isLarge}
          height={0}
          initial={false}
          ref={canvas}
          transition={isStill ? atOnce : arrival}
          width={0}
        />
        <PageLoading
          state={isSmallShown ? PageState.READY : large}
          words={{ ...words, onRetry: retry }}
        />
      </div>
    </div>
  );
}

type PageSlideProps = { isNear: boolean; page: ShownPage; words: SlideWords };

export type ShownPage = {
  draw: Draw | null;
  isReady: boolean;
  key: string;
  paint: PaintPage;
  title: string;
};

export type SlideWords = Omit<LoadingWords, 'onRetry'>;
