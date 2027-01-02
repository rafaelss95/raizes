import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { LevelStep } from '#source/client/family/level-moves';
import { LevelMoveLine } from '#source/client/design-system/level-move-line';
import { MoveDirection } from '#source/client/design-system/move-rows';
import { isGuest } from '#source/client/family/family-store';
import { LevelMove, levelMove } from '#source/client/family/level-moves';
import { stepWords } from '#source/client/family/level-step-words';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { SheetLine } from '#source/client/features/person-sheet/sheet-line';
import { lastSteps } from '#source/client/panel/last-level-steps';
import { levelMoveText, levelMoveTexts } from '#source/client/texts/level-move-texts';

const directions = {
  [LevelMove.DOWN]: MoveDirection.DOWN,
  [LevelMove.UP]: MoveDirection.UP,
} satisfies Record<LevelMove, MoveDirection>;

export function LevelMovesLine({ person }: LevelMovesLineProps): ReactNode {
  const steps = isGuest() ? [] : lastSteps(person.id);
  return steps.length === 0 ? null : (
    <SheetLine label={levelMoveTexts.heading}>
      {steps.map((step) => (
        <MovedLevel
          key={`${step.createdAt} ${stepWords(person, step)}`}
          person={person}
          step={step}
        />
      ))}
    </SheetLine>
  );
}

function MovedLevel({ person, step }: MovedLevelProps): ReactNode {
  const move = levelMove(step);
  return (
    <LevelMoveLine
      detail={<GlossaryText>{stepWords(person, step)}</GlossaryText>}
      direction={directions[move]}
      title={<GlossaryText>{levelMoveText(move, step.createdAt)}</GlossaryText>}
    />
  );
}

type LevelMovesLineProps = { person: Person };

type MovedLevelProps = { person: Person; step: LevelStep };
