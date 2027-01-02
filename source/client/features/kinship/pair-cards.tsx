import type { ReactNode, Ref } from 'react';
import type { KinshipPair } from '#source/client/kinship-window/kinship-pair';
import { isViewer } from '#source/client/app/viewer';
import { ChoiceCards } from '#source/client/design-system/choice-cards';
import { nameWithSurname } from '#source/client/family/names';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { Slot } from '#source/client/kinship-window/kinship-pair';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';

export function PairCards({ firstCard, onPick, pair, secondCard }: PairCardsProps): ReactNode {
  return (
    <ChoiceCards.Root>
      <PersonCard card={firstCard} onPick={onPick} pair={pair} slot={Slot.FIRST} />
      <PersonCard card={secondCard} onPick={onPick} pair={pair} slot={Slot.SECOND} />
    </ChoiceCards.Root>
  );
}

function nameIn(id: string | null): string {
  if (id == null) {
    return kinshipWindowCopy.choosePerson;
  }
  return isViewer(id) ? kinshipWindowCopy.you : nameWithSurname(id);
}

function PersonCard({ card, onPick, pair, slot }: PersonCardProps): ReactNode {
  const id = pair[slot];
  return (
    <ChoiceCards.Card
      isOpen={pair.choosing === slot}
      name={nameIn(id)}
      note={id == null ? null : kinshipWindowCopy.change}
      onPress={() => onPick(slot)}
      picture={
        id == null ? (
          <ChoiceCards.Empty>{kinshipWindowCopy.unknownPerson}</ChoiceCards.Empty>
        ) : (
          <FamilyMonogram personId={id} />
        )
      }
      ref={card}
    />
  );
}

type CardRef = Ref<HTMLButtonElement>;

type CardRefs = { firstCard: CardRef; secondCard: CardRef };

type PairCardsProps = CardRefs & PickedPair;

type PersonCardProps = PickedPair & PlacedCard;

type PickedPair = { onPick: (slot: Slot) => void; pair: KinshipPair };

type PlacedCard = { card: CardRef; slot: Slot };
