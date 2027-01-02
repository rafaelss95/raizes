import type { ReactNode, RefObject } from 'react';
import type { FilmChoice } from '#source/client/design-system/film-choices';
import type { SentenceFit } from '#source/client/design-system/film-ending';
import type { OpeningNarration } from '#source/client/scenes/opening/opening-narration';
import { ChoiceIcon, ChoiceLook, FilmChoices } from '#source/client/design-system/film-choices';
import { FilmEnding, FilmStage } from '#source/client/design-system/film-ending';
import { lineageOf } from '#source/client/scenes/lineage/lineage-steps';
import {
  firstPathHint,
  firstPathTitle,
  historyPathTitle,
  OpeningPath,
} from '#source/client/scenes/opening/opening-paths';
import { historyHint, openingTexts } from '#source/client/texts/opening-texts';

export function OpeningEnding({ film, id, onChoose, reference }: OpeningEndingProps): ReactNode {
  const { depth, fit, narration } = film;
  const { ancestorCount, extra, sentence, stage } = narration;
  return (
    <FilmEnding
      count={ancestorCount}
      extra={extra}
      fit={fit}
      reference={reference}
      sentence={sentence}
      stage={stage}
    >
      <FilmChoices
        choices={pathChoices(id, depth, onChoose)}
        isOffered={stage === FilmStage.READY}
        question={openingTexts.whereToStart}
      />
    </FilmEnding>
  );
}

function pathChoices(
  id: string,
  depth: number,
  onChoose: OpeningEndingProps['onChoose'],
): ReadonlyArray<FilmChoice> {
  const historyCount = lineageOf(id).steps.length;
  return [
    historyCount === 0
      ? []
      : {
          hint: historyHint(historyCount),
          icon: ChoiceIcon.PEN,
          look: ChoiceLook.MAIN,
          onPress: () => onChoose(OpeningPath.LINEAGE),
          title: historyPathTitle(id),
        },
    {
      hint: firstPathHint(id, depth),
      icon: ChoiceIcon.TREE,
      look: historyCount === 0 ? ChoiceLook.MAIN : ChoiceLook.PLAIN,
      onPress: () => onChoose(OpeningPath.TREE),
      title: firstPathTitle(id),
    },
    {
      hint: openingTexts.readBestStoriesHint,
      icon: ChoiceIcon.BOOK,
      look: ChoiceLook.PLAIN,
      onPress: () => onChoose(OpeningPath.STORIES),
      title: openingTexts.readBestStories,
    },
    {
      hint: openingTexts.showDocumentsHint,
      icon: ChoiceIcon.PAPER,
      look: ChoiceLook.PLAIN,
      onPress: () => onChoose(OpeningPath.DOCUMENTS),
      title: openingTexts.showDocuments,
    },
  ].flat();
}

type EndingFilm = { depth: number; fit: SentenceFit; narration: OpeningNarration };

type OpeningEndingProps = {
  film: EndingFilm;
  id: string;
  onChoose: (path: OpeningPath) => void;
  reference?: RefObject<HTMLDivElement | null>;
};
