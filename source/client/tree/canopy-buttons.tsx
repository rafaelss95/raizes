import type { ReactNode } from 'react';
import { memo } from 'react';
import type { BudLook } from '#source/client/tree/canopy-scene';
import type { Vacancy } from '#source/client/tree/canopy-types';
import type { Nearness } from '#source/client/tree/scene-part';
import { NewcomerDot } from '#source/client/design-system/tree/card-parts';
import { InlineFlower } from '#source/client/design-system/tree/flower';
import { BranchButton, UnknownCard } from '#source/client/design-system/tree/tree-buttons';
import { personOf } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { inRem } from '#source/client/page/text-scale';
import { newcomerTexts } from '#source/client/texts/newcomer-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { isMiniLevel } from '#source/client/tree/canopy-measures';
import { isAway } from '#source/client/tree/scene-part';

export const BudButton = memo(ButtonOfBud);
export const VacancyButton = memo(ButtonOfVacancy);

function ButtonOfBud({ isNew, look, nearness }: BudButtonProps): ReactNode {
  const { isInBloom, isMini, isOpen, key, label, ownerId, x, y } = look;
  return (
    <BranchButton
      description={isNew ? newcomerTexts.spokenLimb : undefined}
      isAway={isAway(nearness)}
      isMini={isMini}
      isOpen={isOpen}
      label={treeCopy.budLabel(isOpen, label, firstName(ownerId))}
      left={inRem(x)}
      name={key}
      sign={isOpen ? '−' : '+'}
      top={inRem(y)}
    >
      {isMini ? null : label}
      {isInBloom ? <InlineFlower moment={400} size={inRem(15)} /> : null}
      {isNew ? <NewcomerDot /> : null}
    </BranchButton>
  );
}

function ButtonOfVacancy({ nearness, vacancy }: VacancyButtonProps): ReactNode {
  const { childId, height, isFather, level, width, x, y } = vacancy;
  const parent = isFather ? treeCopy.father : treeCopy.mother;
  return (
    <UnknownCard
      height={inRem(height)}
      isAway={isAway(nearness)}
      isMini={isMiniLevel(level)}
      label={treeCopy.vacancyLabel(parent, personOf(childId).name)}
      left={inRem(x - width / 2)}
      name={childId}
      top={inRem(y)}
      width={inRem(width)}
    />
  );
}

type BudButtonProps = { isNew: boolean; look: BudLook; nearness: Nearness };

type VacancyButtonProps = { nearness: Nearness; vacancy: Vacancy };
