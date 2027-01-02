import type { ReactNode } from 'react';
import type { ShownOpening } from '#source/client/scenes/opening/shown-opening';
import { FilmCorner } from '#source/client/design-system/film-corner';
import { FilmStage } from '#source/client/design-system/film-ending';
import { FilmMark } from '#source/client/design-system/film-mark';
import { FilmCaption, FilmPicture } from '#source/client/design-system/film-picture';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import { useFilmParts } from '#source/client/features/opening/film-parts';
import { OpeningEnding } from '#source/client/features/opening/opening-ending';
import { OpeningRehearsal } from '#source/client/features/opening/opening-rehearsal';
import { useOpeningFilm } from '#source/client/features/opening/use-opening-film';
import { filmTexts } from '#source/client/texts/film-texts';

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
  return (
    <FilmWindow
      label={filmTexts.opening}
      look={FilmLook.OPENING}
      onEscape={isAtEnd ? onClose : film.handleSkip}
      reference={parts.opening}
    >
      <FilmPicture canvas={parts.canvas} glow={parts.glow} />
      <FilmMark isShown={film.isMarkShown} name={filmTexts.siteName} />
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
          {filmTexts.saveImage}
        </FilmCorner>
      ) : (
        <FilmCorner key="skip" onPress={handleSkip}>
          {filmTexts.skip}
        </FilmCorner>
      )}
    </FilmWindow>
  );
}

type OpeningStoryProps = { opening: ShownOpening };
