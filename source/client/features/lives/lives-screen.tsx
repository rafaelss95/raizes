import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { FilmCorner } from '#source/client/design-system/film-corner';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import { ScrollStage, StagePace } from '#source/client/design-system/scroll-stage';
import { StoryActionLook, StoryFilm } from '#source/client/design-system/story-film';
import { personOf } from '#source/client/family/family-store';
import { shortPersonName } from '#source/client/family/names';
import { useLives } from '#source/client/features/lives/use-lives';
import { aliveIn, currentYear, lifeSpans } from '#source/client/scenes/lives/life-spans';
import { aliveText, lifeYearsText, livesTexts } from '#source/client/texts/lives-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const NAME_COUNT = 2;

export function LivesScreen({ onClose }: ScreenProps): ReactNode {
  const film = useRef<HTMLDivElement>(null);
  return (
    <FilmWindow label={pageCopy.lives} look={FilmLook.STORY} onEscape={onClose} reference={film}>
      <LivesFilm onClose={onClose} />
      <FilmCorner onPress={onClose}>{livesTexts.close}</FilmCorner>
    </FilmWindow>
  );
}

function LivesFilm({ onClose }: LivesFilmProps): ReactNode {
  const spans = lifeSpans(currentStartPersonId());
  const lives = useLives(spans);
  const { chosenId, isAtEnd, isPlaying, year } = lives;
  const chosen = spans.find(({ id }) => id === chosenId);
  const [oldest = null] = spans;
  const handlePerson = (): void => {
    onClose();
    if (chosenId != null) {
      pageAction('openPerson')(chosenId);
    }
  };
  return (
    <>
      <ScrollStage
        canvas={lives.canvas}
        count={lives.stepCount}
        label={pageCopy.lives}
        onPoint={lives.handlePoint}
        onScroll={lives.handleScroll}
        pace={StagePace.STEPS}
        scroller={lives.scroller}
      >
        <StoryFilm.Year>{String(year)}</StoryFilm.Year>
        <StoryFilm.Note>
          {chosen == null
            ? noteOf(year, oldest?.from ?? year)
            : lifeYearsText(personOf(chosen.id).name, chosen)}
        </StoryFilm.Note>
      </ScrollStage>
      <StoryFilm.Actions>
        <StoryFilm.Action
          isHidden={chosen == null}
          look={StoryActionLook.PLAIN}
          onPress={handlePerson}
        >
          {livesTexts.person}
        </StoryFilm.Action>
        <StoryFilm.Action look={StoryActionLook.MAIN} onPress={lives.handlePlay}>
          {chosen == null ? playText(isPlaying, isAtEnd) : livesTexts.continue}
        </StoryFilm.Action>
      </StoryFilm.Actions>
    </>
  );
}

function noteOf(year: number, firstYear: number): string {
  if (year < firstYear) {
    return livesTexts.explained;
  }
  const people = aliveIn(lifeSpans(currentStartPersonId()), year);
  const names = people
    .flatMap(({ depth, id }) => (depth == null || depth === 0 ? [] : [{ depth, id }]))
    .toSorted((one, other) => one.depth - other.depth)
    .slice(0, NAME_COUNT)
    .map(({ id }) => shortPersonName(personOf(id)));
  return aliveText({ count: people.length, isToday: year === currentYear(), names });
}

function playText(isPlaying: boolean, isAtEnd: boolean): string {
  if (isPlaying) {
    return livesTexts.pause;
  }
  return isAtEnd ? livesTexts.playAgain : livesTexts.play;
}

type LivesFilmProps = { onClose: () => void };
