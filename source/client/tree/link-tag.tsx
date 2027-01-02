import type { ReactNode } from 'react';
import { memo } from 'react';
import type { LinkTagLook } from '#source/client/tree/link-tags';
import type { Nearness } from '#source/client/tree/scene-part';
import { LevelTag } from '#source/client/design-system/tree/tree-buttons';
import { inRem } from '#source/client/page/text-scale';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { isAway } from '#source/client/tree/scene-part';

export const LinkTag = memo(TagOfLink);

function TagOfLink({ look, nearness }: LinkTagProps): ReactNode {
  const { id, level, x, y } = look;
  return (
    <LevelTag isAway={isAway(nearness)} left={inRem(x)} level={level} name={id} top={inRem(y)}>
      {confidenceTexts.levels[level]}
    </LevelTag>
  );
}

type LinkTagProps = { look: LinkTagLook; nearness: Nearness };
