import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import type { JourneyStory } from '#source/client/scenes/journey/journey-story';
import type { ShownJourney } from '#source/client/scenes/journey/shown-journey';
import { canEditPerson } from '#source/client/access/edit-right';
import { useStore } from '#source/client/app/use-store';
import { AnimatedText } from '#source/client/design-system/animated-text';
import { FilmLook, FilmWindow } from '#source/client/design-system/film-window';
import {
  JourneyCanvas,
  JourneyPeople,
  JourneyPerson,
  JourneyPlace,
  JourneyStage,
  JourneyTell,
  JourneyText,
} from '#source/client/design-system/journey-text';
import { SceneIconButton, SceneIconButtonLook } from '#source/client/design-system/scene-button';
import { SceneSkip } from '#source/client/design-system/scene-buttons';
import { SceneShape } from '#source/client/design-system/scene-icon';
import { firstName } from '#source/client/family/names';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { useJourneyFilm } from '#source/client/features/journey/use-journey-film';
import { personWithoutPlace } from '#source/client/scenes/journey/journey-story';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import { journeyTexts } from '#source/client/texts/journey-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function JourneyView({ journey }: JourneyViewProps): ReactNode {
  const { onClose, onGone } = journey;
  const reference = useRef<HTMLDivElement>(null);
  useEffect(() => onGone, [onGone]);
  return (
    <FilmWindow
      label={pageCopy.journey}
      look={FilmLook.JOURNEY}
      onEscape={onClose}
      reference={reference}
    >
      <JourneyFilmed journey={journey} />
      <SceneIconButton
        label={pageCopy.close}
        look={SceneIconButtonLook.ROUND}
        onPress={onClose}
        shape={SceneShape.CLOSE}
      />
    </FilmWindow>
  );
}

function JourneyFilmed({ journey }: JourneyViewProps): ReactNode {
  const { film, onPerson } = journey;
  const { canvas, text } = useJourneyFilm(film);
  const story = useStore(film.story);
  return (
    <>
      <JourneyCanvas reference={canvas} />
      <JourneyText
        places={<Places chosenPlaceId={story.chosenPlaceId} journey={journey} />}
        reference={text}
        stage={story.isArrived ? JourneyStage.ARRIVED : JourneyStage.TRAVELING}
        title={story.title}
      >
        <Told onPerson={onPerson} story={story} />
      </JourneyText>
      <SceneSkip onPress={() => film.skip()}>
        {story.isArrived ? journeyTexts.watchAgain : journeyTexts.skip}
      </SceneSkip>
    </>
  );
}

function Places({ chosenPlaceId, journey }: PlacesProps): ReactNode {
  const { film, onTell } = journey;
  const untoldId = personWithoutPlace(film.scene);
  return (
    <>
      {untoldId == null || canEditPerson(untoldId) ? null : (
        <JourneyTell onPress={() => onTell(untoldId)}>{journeyTexts.suggest}</JourneyTell>
      )}
      {[...film.scene.onMap].map(([placeId, personIds]) => {
        const isChosen = placeId === chosenPlaceId;
        return (
          <JourneyPlace
            count={personIds.length}
            isChosen={isChosen}
            key={placeId}
            name={placeOf(placeId).name}
            onPress={() => (isChosen ? film.leavePlace() : film.choosePlace(placeId))}
          />
        );
      })}
    </>
  );
}

function Told({ onPerson, story }: ToldProps): ReactNode {
  const { personIds, sentence } = story;
  return personIds.length === 0 ? (
    <AnimatedText text={sentence} />
  ) : (
    <JourneyPeople>
      {personIds.map((id) => (
        <JourneyPerson key={id} name={firstName(id)} onPress={() => onPerson(id)}>
          <FamilyMonogram personId={id} />
        </JourneyPerson>
      ))}
    </JourneyPeople>
  );
}

type JourneyViewProps = { journey: ShownJourney };

type PlacesProps = { chosenPlaceId: string | null; journey: ShownJourney };

type ToldProps = { onPerson: (id: string) => void; story: JourneyStory };
