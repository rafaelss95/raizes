import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import type { Disagreement } from '#source/client/family/disagreements';
import type { ComparedPair } from '#source/client/scenes/compare/compare-state';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { ChoicePills, ChoicePillsLook } from '#source/client/design-system/choice-pills';
import { CompareTopics } from '#source/client/design-system/compare-choices';
import { CompareSide } from '#source/client/design-system/compare-side';
import { CompareView, CompareWindow } from '#source/client/design-system/compare-window';
import { personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { ComparedSide } from '#source/client/features/compare/compared-side';
import { DocumentPicker } from '#source/client/features/compare/document-picker';
import {
  changedPair,
  comparedDocument,
  comparedPair,
  comparedTopics,
  PairSide,
  readingIn,
} from '#source/client/scenes/compare/compare-state';
import { compareTexts } from '#source/client/texts/compare-texts';
import { disagreementTexts } from '#source/client/texts/disagreements-texts';

const otherSides = {
  [PairSide.FIRST]: PairSide.SECOND,
  [PairSide.SECOND]: PairSide.FIRST,
} satisfies Record<PairSide, PairSide>;
const sides = Object.values(PairSide);
const views = [
  { text: compareTexts.picture, value: CompareView.PICTURE },
  { text: compareTexts.text, value: CompareView.TEXT },
] as const;

export function CompareScreen({ onClose, value }: ScreenProps): ReactNode {
  const [compared, setCompared] = useState(() => comparedPair(value));
  const [pickingSide, setPickingSide] = useState<PairSide | null>(null);
  const [view, setView] = useState(CompareView.PICTURE);
  const { number, pair, topicIndex } = compared;
  if (compared.value !== value) {
    setCompared({ ...comparedPair(value), number: number + 1 });
    setPickingSide(null);
  }
  const topics = comparedTopics(pair);
  return (
    <CompareWindow
      closeLabel={compareTexts.close}
      onEscape={() => {
        if (pickingSide == null) {
          onClose();
        } else {
          setPickingSide(null);
        }
      }}
      title={compareTexts.title}
      view={view}
    >
      {topics.length === 0 ? null : (
        <CompareTopics
          topics={topics.map((topic, index) => ({
            isChosen: index === topicIndex,
            key: `${topic.personId} ${topic.kind}`,
            onPress: (): void =>
              setCompared({ ...compared, number: number + 1, topicIndex: index }),
            text: topicText(topic),
          }))}
        />
      )}
      <ViewPills chosen={view} onChoose={setView} />
      <Sides
        compared={compared}
        onChange={(changed) => {
          setCompared(changed);
          openedWindow(WindowName.COMPARE, changed.value);
        }}
        onPick={setPickingSide}
        pickingSide={pickingSide}
        topic={topics[topicIndex]}
      />
    </CompareWindow>
  );
}

function Sides({ compared, onChange, onPick, pickingSide, topic }: SidesProps): ReactNode {
  const [returned, setReturned] = useState<SideReturn>({ count: 0, side: PairSide.FIRST });
  const { number, pair } = compared;
  const leavePicker = useCallback(
    (side: PairSide) => {
      onPick(null);
      setReturned(({ count }) => ({ count: count + 1, side }));
    },
    [onPick],
  );
  return (
    <>
      <CompareSide.Frame>
        {sides.map((side) => (
          <ComparedSide
            familyDocument={comparedDocument(pair[side])}
            key={side}
            number={number}
            onPick={() => onPick(side)}
            reading={readingIn(topic, pair[side])}
            returnCount={returned.side === side ? returned.count : 0}
          />
        ))}
      </CompareSide.Frame>
      {pickingSide == null ? null : (
        <DocumentPicker
          onBack={() => leavePicker(pickingSide)}
          onChoose={(id) => {
            onChange(changedPair(compared, pickingSide, id));
            leavePicker(pickingSide);
          }}
          otherId={pair[otherSides[pickingSide]]}
        />
      )}
    </>
  );
}

function topicText({ kind, personId }: Disagreement): string {
  return `${disagreementTexts.kinds[kind].of} ${firstName(personOf(personId).id)}`;
}

function ViewPills({ chosen, onChoose }: ViewPillsProps): ReactNode {
  return (
    <ChoicePills
      chosen={chosen}
      label={compareTexts.views}
      look={ChoicePillsLook.COMPARE}
      onChoose={onChoose}
      options={views}
    />
  );
}

type SideReturn = { count: number; side: PairSide };

type SidesProps = {
  compared: ComparedPair;
  onChange: (changed: ComparedPair) => void;
  onPick: (side: PairSide | null) => void;
  pickingSide: PairSide | null;
  topic: Disagreement | undefined;
};

type ViewPillsProps = { chosen: CompareView; onChoose: (view: CompareView) => void };
