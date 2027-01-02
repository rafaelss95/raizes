import type { ReactNode } from 'react';
import { memo } from 'react';
import type { CardLook } from '#source/client/tree/card-look';
import type { Nearness } from '#source/client/tree/scene-part';
import { NewcomerBadge } from '#source/client/design-system/tree/card-parts';
import { CardShape, CardState, TreeCard } from '#source/client/design-system/tree/tree-card';
import { isUnproven, pathLevel } from '#source/client/family/path-level';
import { inRem } from '#source/client/page/text-scale';
import { newcomerTexts } from '#source/client/texts/newcomer-texts';
import { isRootRole } from '#source/client/tree/canopy-items';
import { isLinesView, isMiniLevel } from '#source/client/tree/canopy-measures';
import { PersonRole } from '#source/client/tree/canopy-types';
import { PlaqueContents } from '#source/client/tree/plaque-contents';
import { PointContents } from '#source/client/tree/point-contents';
import { isAway, isWaiting } from '#source/client/tree/scene-part';
import { CardMatch } from '#source/client/tree/world-look';

const CardContents = memo(ContentsOfCard);
const matchStates = {
  [CardMatch.HIT]: [CardState.MATCHED],
  [CardMatch.NONE]: [],
  [CardMatch.ON_THE_WAY]: [CardState.ON_THE_WAY],
} satisfies Record<CardMatch, ReadonlyArray<CardState>>;
const sidesByRole = new Map([[PersonRole.GRANDCHILD, PersonRole.COLLATERAL]]);
export const PersonCard = memo(CardOfPerson);

function CardOfPerson(props: PersonCardProps): ReactNode {
  const { isNew, look, nearness } = props;
  const { label, person, placed } = look;
  const { side, width, x, y } = placed;
  return (
    <TreeCard
      description={isNew ? newcomerTexts.spoken : undefined}
      familySide={side}
      id={person.id}
      label={label}
      left={inRem(x - width / 2)}
      level={pathLevel(person.id) ?? undefined}
      shape={shapeOf(placed.level)}
      side={sideOf(placed.role)}
      states={statesOf(props)}
      title={person.name}
      top={inRem(y)}
    >
      {isWaiting(nearness) ? null : <CardContents look={look} />}
      {isNew ? <NewcomerBadge>{newcomerTexts.badge}</NewcomerBadge> : null}
    </TreeCard>
  );
}

function ContentsOfCard({ look }: CardContentsProps): ReactNode {
  return isLinesView() ? <PointContents look={look} /> : <PlaqueContents look={look} />;
}

function shapeOf(level: number): CardShape {
  if (!isLinesView()) {
    return CardShape.PLAQUE;
  }
  return isMiniLevel(level) ? CardShape.MINI : CardShape.POINT;
}

function sideOf(role: PersonRole): PersonRole {
  return sidesByRole.get(role) ?? role;
}

function statesOf(props: PersonCardProps): ReadonlyArray<CardState> {
  const { person, placed } = props.look;
  const isPlaceholder = !isLinesView() && person.isPlaceholder === true;
  return [
    isRootRole(placed.role) ? [CardState.START] : [],
    isPlaceholder ? [CardState.PLACEHOLDER] : [],
    isUnproven(person.id) ? [CardState.UNPROVEN] : [],
    matchStates[props.match],
    props.isSelected ? [CardState.SELECTED] : [],
    props.isDimmed ? [CardState.DIMMED] : [],
    isAway(props.nearness) ? [CardState.AWAY] : [],
  ].flat();
}

type CardContentsProps = { look: CardLook };

type PersonCardProps = {
  isDimmed: boolean;
  isNew: boolean;
  isSelected: boolean;
  look: CardLook;
  match: CardMatch;
  nearness: Nearness;
};
