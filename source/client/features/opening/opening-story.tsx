import type { ReactNode } from 'react';
import type { ShownOpening } from '#source/client/scenes/opening/shown-opening';
import { WindowName } from '#source/client/app/open-windows';
import { FilmCorner } from '#source/client/design-system/film-corner';
import { FilmStage } from '#source/client/design-system/film-ending';
import { FilmMark } from '#source/client/design-system/film-mark';
import { FilmCaption, FilmPicture } from '#source/client/design-system/film-picture';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import { useFilmParts } from '#source/client/features/opening/film-parts';
import { OpeningEnding } from '#source/client/features/opening/opening-ending';
import { OpeningRehearsal } from '#source/client/features/opening/opening-rehearsal';
import { useOpeningFilm } from '#source/client/features/opening/use-opening-film';
import { isFrontWindow } from '#source/client/scenes/camera/front-window';
import { pageCopy } from '#source/client/texts/page-texts';

export function OpeningStory({ opening }: OpeningStoryProps): ReactNode {
  const { beginning, id, onChoose, onClose, onShare } = opening;
  const parts = useFilmParts();
  const film = useOpeningFilm({ beginning, id, parts });
  const { narration } = film;
  const hasEnding = narration.stage !== FilmStage.GREETING;
  const isAtEnd = narration.stage === FilmStage.READY;
  const handleSkip = (): void => {
    film.handleSkip();
    parts.opening.current?.focus({ preventScroll: true });
  };
  const handleEscape = (): void => {
    if (isFrontWindow(WindowName.OPENING)) {
      (isAtEnd ? onClose : film.handleSkip)();
    }
  };
  return (
    <FilmWindow
      label={pageCopy.opening}
      look={FilmLook.OPENING}
      onEscape={handleEscape}
      reference={parts.opening}
    >
      <FilmPicture canvas={parts.canvas} glow={parts.glow} />
      <FilmMark isShown={film.isMarkShown} name={pageCopy.siteName} />
      <FilmCaption text={narration.caption} />
      {hasEnding ? <OpeningEnding film={film} id={id} onChoose={onChoose} /> : null}
      {film.isMeasuring ? (
        <OpeningRehearsal
          id={id}
          onChoose={onChoose}
          onMeasure={film.handleMeasure}
          opening={parts.opening}
        />
      ) : null}
      {isAtEnd ? (
        <FilmCorner key="share" onPress={onShare}>
          {pageCopy.saveImage}
        </FilmCorner>
      ) : (
        <FilmCorner key="skip" onPress={handleSkip}>
          {pageCopy.skip}
        </FilmCorner>
      )}
    </FilmWindow>
  );
}

type OpeningStoryProps = { opening: ShownOpening };
