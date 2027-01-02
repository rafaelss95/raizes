import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { currentStartPersonId } from '#source/client/app/start-person';
import { isViewer } from '#source/client/app/viewer';
import { FilmCorner } from '#source/client/design-system/film-corner';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import { StoryActionLook, StoryFilm } from '#source/client/design-system/story-film';
import { firstName } from '#source/client/family/names';
import {
  LineageEnd,
  LineageStart,
  LineageStepPage,
} from '#source/client/features/lineage/lineage-pages';
import { lineageOf } from '#source/client/scenes/lineage/lineage-steps';
import { lineageLabel, lineageTexts } from '#source/client/texts/lineage-texts';

const PAGES_AROUND = 2;

export function LineageScreen({ onClose }: ScreenProps): ReactNode {
  const film = useRef<HTMLDivElement>(null);
  const startId = currentStartPersonId();
  const [index, setIndex] = useState(0);
  const lineage = lineageOf(startId);
  const { steps } = lineage;
  const step = steps[index - 1];
  const oldest = steps.at(-1);
  const isAtEnd = index > steps.length;
  const ownerName = isViewer(startId) ? null : firstName(startId);
  const next = steps[index]?.handwriting;
  const handleTree = (): void => {
    onClose();
    if (oldest != null) {
      pageAction('openPerson')(oldest.id);
    }
  };
  return (
    <FilmWindow
      label={lineageLabel(ownerName)}
      look={FilmLook.STORY}
      onEscape={onClose}
      reference={film}
    >
      <StoryFilm.Progress count={steps.length + PAGES_AROUND} index={index} />
      <StoryFilm.Page key={index}>
        {index === 0 ? <LineageStart lineage={lineage} ownerName={ownerName} /> : null}
        {step == null ? null : <LineageStepPage startId={startId} step={step} />}
        {isAtEnd ? <LineageEnd lineage={lineage} startId={startId} /> : null}
      </StoryFilm.Page>
      <StoryFilm.Actions>
        <StoryFilm.Action
          isHidden={index === 0}
          look={StoryActionLook.PLAIN}
          onPress={() => setIndex(index - 1)}
        >
          {lineageTexts.back}
        </StoryFilm.Action>
        <StoryFilm.Action
          look={StoryActionLook.MAIN}
          onPress={isAtEnd ? handleTree : (): void => setIndex(index + 1)}
        >
          {isAtEnd ? lineageTexts.inTree : nextText(index)}
        </StoryFilm.Action>
      </StoryFilm.Actions>
      <FilmCorner onPress={onClose}>{lineageTexts.close}</FilmCorner>
      <StoryFilm.Ahead pictures={next == null ? [] : [next.inks, next.strip].flat()} />
    </FilmWindow>
  );
}

function nextText(index: number): string {
  return index === 0 ? lineageTexts.begin : lineageTexts.continue;
}
