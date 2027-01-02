import type { ReactNode } from 'react';
import { useCallback, useMemo } from 'react';
import type { AreaMap } from '#source/client/design-system/area-map';
import type { ShownPage } from '#source/client/design-system/page-slide';
import type { Sample, SampleName } from '#source/client/scenes/book-preview/samples';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { PageState } from '#source/client/design-system/page-state';
import { PageViewer } from '#source/client/design-system/page-viewer';
import { copyOf } from '#source/client/features/book/page-copy';
import { samplePageNumber, samples } from '#source/client/scenes/book-preview/samples';
import { tilePicture } from '#source/client/scenes/book-preview/tile-pictures';
import { measuredBookToEnlarge } from '#source/client/scenes/book/book-measure';
import { drawingScale } from '#source/client/scenes/camera/canvas-frame';
import { bookTexts, samplePlaceText } from '#source/client/texts/book-texts';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const SHARPNESS = 3;
const words = {
  failure: bookTexts.pageFailure,
  retryLabel: loadingTexts.tryAgain,
  waiting: bookTexts.openingPage,
};

export function EnlargedPages(props: EnlargedPagesProps): ReactNode {
  const { areas, chosen, name, onLeft, onShow } = props;
  const shown = useMemo(() => samples.filter(({ part }) => chosen.has(part)), [chosen]);
  const pages = useMemo(() => shown.map((sample) => shownPage(sample)), [shown]);
  const place = shown.findIndex((sample) => sample.name === name);
  const homeOf = useCallback(
    (index: number) => areas.screenAreaOf(shown[index]?.name ?? ''),
    [areas, shown],
  );
  const showPlace = useCallback(
    (index: number) => onShow(shown[index]?.name ?? null),
    [onShow, shown],
  );
  return (
    <PageViewer
      homeOf={homeOf}
      onLeft={onLeft}
      onPlace={showPlace}
      pages={pages}
      place={place}
      texts={{
        close: pageCopy.close,
        label: pageCopy.book,
        next: pageCopy.nextPage,
        place: samplePlaceText(place + 1, shown.length),
        previous: pageCopy.previousPage,
        words,
      }}
    />
  );
}

async function paintLargePage(sample: Sample, canvas: HTMLCanvasElement): Promise<boolean> {
  const book = await measuredBookToEnlarge();
  const page = book?.pages[samplePageNumber(sample, book) - 1];
  if (page == null) {
    return false;
  }
  const scale = drawingScale(SHARPNESS);
  Object.assign(canvas, {
    height: Math.round(canvas.clientHeight * scale),
    width: Math.round(canvas.clientWidth * scale),
  });
  return page.drawOn(canvas);
}

function shownPage(sample: Sample): ShownPage {
  const { art, state } = tilePicture(sample.name);
  return {
    draw: copyOf(art),
    isReady: state === PageState.READY,
    key: sample.name,
    paint: (canvas) => paintLargePage(sample, canvas),
    title: sample.title,
  };
}

type EnlargedPagesProps = {
  areas: AreaMap;
  chosen: ReadonlySet<BookPart>;
  name: SampleName;
  onLeft: () => void;
  onShow: (name: SampleName | null) => void;
};
