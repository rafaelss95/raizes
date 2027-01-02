import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { isViewer } from '#source/client/app/viewer';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import {
  AbsenceAnswer,
  AbsenceDotLook,
  AbsenceTree,
} from '#source/client/design-system/absence-tree';
import { FilmCorner } from '#source/client/design-system/film-corner';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import { StoryActionLook, StoryFilm } from '#source/client/design-system/story-film';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { firstName } from '#source/client/family/names';
import {
  absenceDrawing,
  DRAWING_HEIGHT_IN_PIXELS,
  DRAWING_WIDTH_IN_PIXELS,
} from '#source/client/scenes/absence/absence-drawing';
import {
  absencePath,
  absentGenerations,
  watcherId,
} from '#source/client/scenes/absence/absent-family';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import {
  absenceQuestion,
  absenceTexts,
  absentCountText,
  isOneText,
  pathText,
  staysText,
} from '#source/client/texts/absence-texts';

const STEP_IN_MILLISECONDS = 320;

export function AbsenceScreen({ onClose, value: id }: ScreenProps): ReactNode {
  const film = useRef<HTMLDivElement>(null);
  const { change, isFading, isLost, lostCount } = useLoss(absentGenerations(id).length);
  return (
    <FilmWindow
      label={absenceQuestion(firstName(id))}
      look={FilmLook.STORY}
      onEscape={onClose}
      reference={film}
    >
      <StoryFilm.Page>
        <StoryFilm.Title>{absenceQuestion(firstName(id))}</StoryFilm.Title>
        <AbsenceDots id={id} lostCount={lostCount} />
        <AbsenceAnswer>
          {lostCount === 0 ? (
            <AbsenceStart id={id} />
          ) : (
            <AbsenceCount id={id} isLost={isLost} lostCount={lostCount} />
          )}
        </AbsenceAnswer>
      </StoryFilm.Page>
      <StoryFilm.Actions>
        <StoryFilm.Action
          isHidden={!isLost}
          look={StoryActionLook.PLAIN}
          onPress={() =>
            pageAction('openReport')([ReportKind.DESCENDANTS, id].join(VALUE_SEPARATOR))
          }
        >
          {absenceTexts.who}
        </StoryFilm.Action>
        <StoryFilm.Action isHidden={isFading} look={StoryActionLook.MAIN} onPress={change}>
          {isLost ? absenceTexts.bringBack : absenceTexts.see}
        </StoryFilm.Action>
      </StoryFilm.Actions>
      <FilmCorner onPress={onClose}>{absenceTexts.close}</FilmCorner>
    </FilmWindow>
  );
}

function AbsenceCount({ id, isLost, lostCount }: AbsenceCountProps): ReactNode {
  const generations = absentGenerations(id);
  const count = generations.slice(1, lostCount).flat().length;
  return (
    <>
      <StoryFilm.Year>{String(count)}</StoryFilm.Year>
      <StoryFilm.Kinship>{absentCountText(count)}</StoryFilm.Kinship>
      {isLost ? <StoryFilm.Note>{watcherText(id, count)}</StoryFilm.Note> : null}
    </>
  );
}

function AbsenceDots({ id, lostCount }: AbsenceDotsProps): ReactNode {
  const generations = useMemo(() => {
    const path = absencePath(id);
    return absenceDrawing(absentGenerations(id), path.length === 0 ? [id] : path).map(
      (dots, depth) => ({
        dots: dots.map(({ from, id: key, isOnPath, radius, x, y }) => ({
          from,
          key,
          look: isOnPath ? AbsenceDotLook.PATH : AbsenceDotLook.PLAIN,
          name: isOnPath ? shortName(key) : null,
          radius,
          x,
          y,
        })),
        key: String(depth),
      }),
    );
  }, [id]);
  return (
    <AbsenceTree
      generations={generations}
      height={DRAWING_HEIGHT_IN_PIXELS}
      lostCount={lostCount}
      width={DRAWING_WIDTH_IN_PIXELS}
    />
  );
}

function AbsenceStart({ id }: AbsenceStartProps): ReactNode {
  return (
    <StoryFilm.Note>
      {absencePath(id).length === 0
        ? absenceTexts.dots
        : `${absenceTexts.dots} ${pathText(shortName(watcherId()))}`}
    </StoryFilm.Note>
  );
}

function shortName(id: string): string {
  return isViewer(id) ? absenceTexts.you : firstName(id);
}

function watcherText(id: string, count: number): string {
  const watcher = watcherId();
  const isOne = absencePath(id).length > 0;
  if (!isViewer(watcher)) {
    return isOne ? isOneText(firstName(watcher), count) : staysText(firstName(watcher));
  }
  if (!isOne) {
    return absenceTexts.youStay;
  }
  return count === 1 ? absenceTexts.onlyYou : absenceTexts.youAreOne;
}

function useLoss(generationCount: number): Loss {
  const isStill = useMotionReduced();
  const [lostCount, setLostCount] = useState(0);
  const isLost = lostCount === generationCount;
  const isFading = lostCount > 0 && !isLost;
  useEffect(() => {
    const timer = isFading
      ? setTimeout(() => setLostCount(lostCount + 1), STEP_IN_MILLISECONDS)
      : undefined;
    return (): void => clearTimeout(timer);
  }, [isFading, lostCount]);
  const change = (): void => {
    const firstCount = isStill ? generationCount : 1;
    setLostCount(isLost ? 0 : firstCount);
  };
  return { change, isFading, isLost, lostCount };
}

type AbsenceCountProps = { id: string; isLost: boolean; lostCount: number };

type AbsenceDotsProps = { id: string; lostCount: number };

type AbsenceStartProps = { id: string };

type Loss = { change: () => void; isFading: boolean; isLost: boolean; lostCount: number };
