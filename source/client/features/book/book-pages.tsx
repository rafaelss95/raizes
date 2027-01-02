import type { ReactNode } from 'react';
import { useCallback } from 'react';
import type { AreaMap } from '#source/client/design-system/area-map';
import type { Draw } from '#source/client/design-system/drawing';
import type { Sample, SampleName } from '#source/client/scenes/book-preview/samples';
import type { BookPart } from '#source/client/scenes/book/book-types';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { BookStage } from '#source/client/design-system/book-stage';
import { PageState } from '#source/client/design-system/page-state';
import { PageTiles } from '#source/client/design-system/page-tiles';
import { copyOf } from '#source/client/features/book/page-copy';
import { DeskArea, usePageMoves } from '#source/client/features/book/use-page-moves';
import { coverSheet } from '#source/client/scenes/book-film/cover-sheet';
import { COVER_FADE_IN_SECONDS } from '#source/client/scenes/book-preview/page-moves';
import { tilePage } from '#source/client/scenes/book-preview/page-places';
import { partLabels } from '#source/client/scenes/book-preview/part-label';
import { samples } from '#source/client/scenes/book-preview/samples';
import {
  drawPictureAgain,
  tilePicture,
  tilePictures,
} from '#source/client/scenes/book-preview/tile-pictures';
import { bookDesk } from '#source/client/scenes/book/book-desk';
import { measureBookAgain } from '#source/client/scenes/book/book-measure';
import { bookOrder } from '#source/client/scenes/book/book-types';
import { canvasContext, drawingScale } from '#source/client/scenes/camera/canvas-frame';
import { enlargeText, openAgainText, pageCountText } from '#source/client/texts/book-texts';

const BARE_COVER = -1;
const SHARPNESS = 2;

export function BookPages(props: BookPagesProps): ReactNode {
  const { areas, chosen, enlarged, onEnlarge } = props;
  const { stage } = useStore(bookDesk);
  const { counts } = useStore(tilePictures);
  const { moves, onArrive } = usePageMoves({ areas, chosen, stage });
  const isChoosing = stage === BookStage.CHOICES;
  return (
    <PageTiles.Root area={areas.mark(DeskArea.LAYER)}>
      {bookOrder.map((part) => (
        <PageTiles.Label
          count={countText(counts.get(part))}
          key={part}
          name={partLabels[part]}
          place={moves.labels.get(part) ?? null}
        />
      ))}
      {samples.map((sample, index) => {
        const { name, part, title } = sample;
        const { art, state } = tilePicture(name);
        const hasFailed = state === PageState.FAILED;
        const isInside = chosen.has(part);
        return (
          <PageTiles.Tile
            area={areas.mark(name)}
            draw={copyOf(art)}
            isAway={name === enlarged}
            isLeft={!isChoosing && !isInside}
            isLocked={!isChoosing || !isInside}
            isPile={isPile(sample, counts)}
            key={name}
            label={hasFailed ? openAgainText(title) : enlargeText(title)}
            move={moves.pages.get(name) ?? null}
            name={name}
            onArrive={onArrive}
            onPress={() => (hasFailed ? reopen(name) : onEnlarge(name))}
            size={tilePage}
            state={state}
          >
            {moves.isCovered && index === 0 ? <BareCover /> : null}
          </PageTiles.Tile>
        );
      })}
    </PageTiles.Root>
  );
}

function BareCover(): ReactNode {
  const { rootId } = useStore(bookDesk);
  const draw = useCallback<Draw>(
    (canvas) => {
      const sheet = coverSheet(rootId, drawingScale(SHARPNESS), BARE_COVER).canvas;
      const { height, width } = sheet;
      Object.assign(canvas, { height, width });
      canvasContext(canvas).drawImage(sheet, 0, 0);
    },
    [rootId],
  );
  return <PageTiles.Cover draw={draw} fade={COVER_FADE_IN_SECONDS} />;
}

function countText(count: number | undefined): string {
  return count == null ? '' : pageCountText(count);
}

function isPile({ name, part }: Sample, counts: ReadonlyMap<BookPart, number>): boolean {
  const mates = samples.filter((sample) => sample.part === part);
  return mates.at(-1)?.name === name && (counts.get(part) ?? 0) > mates.length;
}

async function openAgain(name: SampleName): Promise<void> {
  const hasPage = await drawPictureAgain(name);
  if (!hasPage) {
    measureBookAgain();
  }
}

function reopen(name: SampleName): void {
  openAgain(name).catch(ignoreFailure);
}

type BookPagesProps = {
  areas: AreaMap;
  chosen: ReadonlySet<BookPart>;
  enlarged: SampleName | null;
  onEnlarge: (name: SampleName) => void;
};
