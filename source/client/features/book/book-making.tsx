import type { ReactNode } from 'react';
import type { AreaMap } from '#source/client/design-system/area-map';
import { useStore } from '#source/client/app/use-store';
import { FilmScreen } from '#source/client/design-system/book-film';
import { BookRoom } from '#source/client/design-system/book-room';
import { BookStage } from '#source/client/design-system/book-stage';
import { DeskArea } from '#source/client/features/book/use-page-moves';
import { bookDesk } from '#source/client/scenes/book/book-desk';
import { showFilmOn } from '#source/client/scenes/book/book-making';
import { bookPhrases, PhraseLine } from '#source/client/scenes/book/book-phrases';
import { pageCopy } from '#source/client/texts/page-texts';

const filmStages = new Set([BookStage.READY, BookStage.WRITING]);

export function BookMaking({ areas }: BookMakingProps): ReactNode {
  const { share, stage, status } = useStore(bookDesk);
  const { first, second, shown } = useStore(bookPhrases);
  const isPlaying = filmStages.has(stage);
  return (
    <BookRoom.Stage
      status={
        <>
          <BookRoom.Status>{status}</BookRoom.Status>
          <BookRoom.Phrase isShown={shown === PhraseLine.FIRST}>{first}</BookRoom.Phrase>
          <BookRoom.Phrase isShown={shown === PhraseLine.SECOND}>{second}</BookRoom.Phrase>
        </>
      }
    >
      <FilmScreen area={areas.mark(DeskArea.FILM)} play={isPlaying ? showFilmOn : null} />
      <BookRoom.Progress label={pageCopy.book} share={share} />
    </BookRoom.Stage>
  );
}

type BookMakingProps = { areas: AreaMap };
