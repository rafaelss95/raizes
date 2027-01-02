import type { ReactNode } from 'react';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { viewState } from '#source/client/app/view-state';
import { CrossText } from '#source/client/design-system/cross-text';
import { SceneCaption, SceneHint, SceneLight } from '#source/client/design-system/scene-caption';
import { SceneNames } from '#source/client/design-system/scene-names';
import { cardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { kinshipWithName } from '#source/client/family/kinship';
import { roleInList } from '#source/client/family/people-list';
import { TreeScene } from '#source/client/features/tree-3d/tree-scene';
import { openedTree, treeLook } from '#source/client/scenes/tree-3d/open-tree';
import { addTreeGestures, choosePerson } from '#source/client/scenes/tree-3d/tree-gestures';
import { cardCopy } from '#source/client/texts/card-texts';
import { pageCopy } from '#source/client/texts/page-texts';

export function TreeScreen({ onFail }: TreeScreenProps): ReactNode {
  const opened = useStore(openedTree);
  const { captionId, isDaytime, isHintShown } = useStore(treeLook);
  return (
    <>
      {opened == null ? null : <TreeScene key={opened.key} onFail={onFail} opened={opened} />}
      <SceneNames onReady={addTreeGestures} />
      <SceneHint isShown={isHintShown} light={isDaytime ? SceneLight.DAY : SceneLight.NIGHT}>
        {pageCopy.tree3DHint}
      </SceneHint>
      {captionId == null ? null : <Caption key={captionId} personId={captionId} />}
    </>
  );
}

function Caption({ personId }: CaptionProps): ReactNode {
  const person = personOf(personId);
  const role = roleInList(personId);
  const kinship = role.length === 0 ? kinshipWithName(viewState.rootId, personId) : role;
  const detail = [kinship, cardYears(person)].filter((part) => part.length > 0).join(' · ');
  return (
    <SceneCaption
      detail={<CrossText cross={cardCopy.cross} text={detail} />}
      primary={{ label: pageCopy.showPerson, onPress: () => pageAction('selectPerson')(personId) }}
      secondary={{ label: pageCopy.showAll, onPress: () => choosePerson(null) }}
      title={person.name}
    />
  );
}

type CaptionProps = { personId: string };

type TreeScreenProps = { onFail: () => void };
