import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { FilmCorner } from '#source/client/design-system/film-corner';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import { ScrollStage, StagePace } from '#source/client/design-system/scroll-stage';
import { StoryActionLook, StoryFilm } from '#source/client/design-system/story-film';
import { personOf } from '#source/client/family/family-store';
import { useDots } from '#source/client/features/family-dots/use-dots';
import { dotChapters } from '#source/client/scenes/family-dots/dot-chapters';
import { dotTexts } from '#source/client/texts/family-dots-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function DotsScreen({ onClose }: ScreenProps): ReactNode {
  const film = useRef<HTMLDivElement>(null);
  return (
    <FilmWindow label={pageCopy.dots} look={FilmLook.STORY} onEscape={onClose} reference={film}>
      <DotsFilm onClose={onClose} />
      <FilmCorner onPress={onClose}>{dotTexts.close}</FilmCorner>
    </FilmWindow>
  );
}

function DotsFilm({ onClose }: DotsFilmProps): ReactNode {
  const personId = currentStartPersonId();
  const chapters = dotChapters(personId);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const { canvas, goTo, index, onPoint, onScroll, scroller } = useDots({
    chapters,
    chosenId,
    onChoose: setChosenId,
    personId,
  });
  const { note = '', title = '' } = chapters[index] ?? {};
  const isAtEnd = index === chapters.length - 1;
  return (
    <>
      <StoryFilm.Progress count={chapters.length} index={index} />
      <ScrollStage
        canvas={canvas}
        count={chapters.length - 1}
        label={pageCopy.dots}
        onPoint={onPoint}
        onScroll={onScroll}
        pace={StagePace.PAGES}
        scroller={scroller}
      >
        <StoryFilm.Title>{title}</StoryFilm.Title>
        <StoryFilm.Note>{chosenId == null ? note : personOf(chosenId).name}</StoryFilm.Note>
      </ScrollStage>
      <StoryFilm.Actions>
        {chosenId == null ? (
          <StoryFilm.Action
            isHidden={index === 0}
            look={StoryActionLook.PLAIN}
            onPress={() => goTo(index - 1)}
          >
            {dotTexts.back}
          </StoryFilm.Action>
        ) : (
          <PersonAction id={chosenId} onClose={onClose} />
        )}
        <StoryFilm.Action
          look={StoryActionLook.MAIN}
          onPress={isAtEnd ? showLives : (): void => goTo(index + 1)}
        >
          {isAtEnd ? dotTexts.lives : dotTexts.ahead}
        </StoryFilm.Action>
      </StoryFilm.Actions>
    </>
  );
}

function PersonAction({ id, onClose }: PersonActionProps): ReactNode {
  const handlePress = (): void => {
    onClose();
    pageAction('openPerson')(id);
  };
  return (
    <StoryFilm.Action look={StoryActionLook.PLAIN} onPress={handlePress}>
      {dotTexts.person}
    </StoryFilm.Action>
  );
}

function showLives(): void {
  closeWindow(WindowName.DOTS);
  pageAction('openLives')();
}

type DotsFilmProps = { onClose: () => void };

type PersonActionProps = { id: string; onClose: () => void };
