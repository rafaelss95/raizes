import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { FilmCorner } from '#source/client/design-system/film-corner';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import { ScrollStage } from '#source/client/design-system/scroll-stage';
import { StoryActionLook, StoryFilm } from '#source/client/design-system/story-film';
import { personOf } from '#source/client/family/family-store';
import { shortPersonName } from '#source/client/family/names';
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
  const isAtEnd = index === chapters.length - 1;
  const handlePerson = (): void => {
    onClose();
    if (chosenId != null) {
      pageAction('openPerson')(chosenId);
    }
  };
  return (
    <>
      <StoryFilm.Progress count={chapters.length} index={index} />
      <ScrollStage
        canvas={canvas}
        count={chapters.length}
        label={pageCopy.dots}
        onPoint={onPoint}
        onScroll={onScroll}
        scroller={scroller}
      >
        <StoryFilm.Title>{chapters[index]?.title ?? ''}</StoryFilm.Title>
        <StoryFilm.Note>
          {chosenId == null ? (chapters[index]?.note ?? '') : shortPersonName(personOf(chosenId))}
        </StoryFilm.Note>
      </ScrollStage>
      <StoryFilm.Actions>
        <StoryFilm.Action
          isHidden={chosenId == null && index === 0}
          look={StoryActionLook.PLAIN}
          onPress={chosenId == null ? (): void => goTo(index - 1) : handlePerson}
        >
          {chosenId == null ? dotTexts.back : dotTexts.person}
        </StoryFilm.Action>
        <StoryFilm.Action look={StoryActionLook.MAIN} onPress={() => goTo(isAtEnd ? 0 : index + 1)}>
          {isAtEnd ? dotTexts.watchAgain : dotTexts.ahead}
        </StoryFilm.Action>
      </StoryFilm.Actions>
    </>
  );
}

type DotsFilmProps = { onClose: () => void };
