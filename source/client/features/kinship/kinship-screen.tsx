import type { ReactNode } from 'react';
import { useMemo, useRef, useState } from 'react';
import type { LinkActions } from '#source/client/features/common/link-actions';
import type { KinshipPair } from '#source/client/kinship-window/kinship-pair';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useFamily } from '#source/client/app/use-page-state';
import { FilledBody } from '#source/client/design-system/filled-body';
import { WindowHeight } from '#source/client/design-system/window';
import { LinkActionsProvider } from '#source/client/features/common/link-actions';
import { PageWindow } from '#source/client/features/common/page-window';
import { KinshipResult } from '#source/client/features/kinship/kinship-result';
import { PairCards } from '#source/client/features/kinship/pair-cards';
import { PersonPicker } from '#source/client/features/kinship/person-picker';
import { kinshipOpening } from '#source/client/kinship-window/kinship-opening';
import {
  addressOf,
  otherPerson,
  pairFrom,
  Slot,
  withPerson,
  withSlot,
} from '#source/client/kinship-window/kinship-pair';
import { pageCopy } from '#source/client/texts/page-texts';

export function KinshipScreen({ onClose, value }: ScreenProps): ReactNode {
  useFamily();
  const [shown, setShown] = useState<ShownPair>(() => shownFrom(value));
  const { pair } = shown.value === value ? shown : shownFrom(value);
  return (
    <PageWindow
      back={{ label: pageCopy.kinshipBack, onPress: goBack }}
      height={WindowHeight.STEADY}
      title={pageCopy.kinship}
    >
      <FilledBody>
        <ChosenPair
          onChange={(next) => {
            const address = addressOf(next);
            setShown({ pair: next, value: address });
            openedWindow(WindowName.KINSHIP, address);
          }}
          pair={pair}
        />
        <PairResult onLeave={onClose} pair={pair} />
      </FilledBody>
    </PageWindow>
  );
}

function ChosenPair({ onChange, pair }: ChosenPairProps): ReactNode {
  const firstCard = useRef<HTMLButtonElement>(null);
  const secondCard = useRef<HTMLButtonElement>(null);
  const { choosing } = pair;
  return (
    <>
      <PairCards
        firstCard={firstCard}
        onPick={(slot) => onChange(withSlot(pair, slot))}
        pair={pair}
        secondCard={secondCard}
      />
      {choosing == null ? null : (
        <PersonPicker
          chosenId={pair[choosing]}
          hiddenId={otherPerson(pair)}
          key={choosing}
          onPick={(id) => {
            const next = withPerson(pair, id);
            const isFirst = (next.choosing ?? choosing) === Slot.FIRST;
            const card = isFirst ? firstCard : secondCard;
            card.current?.focus({ preventScroll: true });
            onChange(next);
          }}
        />
      )}
    </>
  );
}

function PairResult({ onLeave, pair }: PairResultProps): ReactNode {
  const { choosing, first, second } = pair;
  const actions = useMemo(() => linkActionsAfter(onLeave), [onLeave]);
  return choosing != null || first == null || second == null ? null : (
    <LinkActionsProvider value={actions}>
      <KinshipResult firstId={first} key={addressOf(pair)} secondId={second} />
    </LinkActionsProvider>
  );
}

function goBack(): void {
  if (kinshipOpening.isFromPeople) {
    pageAction('returnToPeople')();
  } else {
    pageAction('openPeople')();
  }
}

function linkActionsAfter(onLeave: () => void): LinkActions {
  return {
    openDocument: (id): void => pageAction('openDocument')(id),
    openPerson: (id): void => {
      onLeave();
      pageAction('openPerson')(id);
    },
  };
}

function shownFrom(value: string): ShownPair {
  return { pair: pairFrom(value), value };
}

type ChosenPairProps = { onChange: (pair: KinshipPair) => void; pair: KinshipPair };

type PairResultProps = { onLeave: () => void; pair: KinshipPair };

type ShownPair = { pair: KinshipPair; value: string };
