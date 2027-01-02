import type { ReactNode } from 'react';
import { CompareButton, CompareShape } from '#source/client/design-system/compare-button';
import { SceneIconButton, SceneIconButtonLook } from '#source/client/design-system/scene-button';
import { SceneShape } from '#source/client/design-system/scene-icon';

enum TurnStep {
  NEXT = 'next-sheet',
  PREVIOUS = 'previous-sheet',
}

export enum SheetTurnsLook {
  COMPARE = 'compare',
  READER = 'reader',
}

const compareShapes = {
  [TurnStep.NEXT]: CompareShape.FORWARD,
  [TurnStep.PREVIOUS]: CompareShape.BACK,
} satisfies Record<TurnStep, CompareShape>;
const looks: Record<SheetTurnsLook, LookParts> = {
  [SheetTurnsLook.COMPARE]: { className: 'compare-sheets', placePart: 'compare-place' },
  [SheetTurnsLook.READER]: {
    className: 'document-sheets',
    part: 'sheet-turns',
    placePart: 'sheet-place',
  },
};
const sceneShapes = {
  [TurnStep.NEXT]: SceneShape.FORWARD,
  [TurnStep.PREVIOUS]: SceneShape.BACK,
} satisfies Record<TurnStep, SceneShape>;

export function SheetTurns({ look, next, place, previous }: SheetTurnsProps): ReactNode {
  const { className, part, placePart } = looks[look];
  return (
    <div className={className} data-part={part}>
      <TurnButton look={look} step={TurnStep.PREVIOUS} turn={previous} />
      <span aria-live="polite" data-part={placePart}>
        {place}
      </span>
      <TurnButton look={look} step={TurnStep.NEXT} turn={next} />
    </div>
  );
}

function TurnButton({ look, step, turn }: TurnButtonProps): ReactNode {
  const { isDisabled, label, onPress } = turn;
  switch (look) {
    case SheetTurnsLook.COMPARE:
      return (
        <CompareButton
          isDisabled={isDisabled}
          label={label}
          onPress={onPress}
          part={step}
          shape={compareShapes[step]}
        />
      );
    case SheetTurnsLook.READER:
      return (
        <SceneIconButton
          isDisabled={isDisabled}
          label={label}
          look={SceneIconButtonLook.SHEET_TURN}
          onPress={onPress}
          part={step}
          shape={sceneShapes[step]}
        />
      );
  }
}

type LookParts = { className: string; part?: string; placePart: string };

type SheetTurn = { isDisabled: boolean; label: string; onPress: () => void };

type SheetTurnsProps = {
  look: SheetTurnsLook;
  next: SheetTurn;
  place: string;
  previous: SheetTurn;
};

type TurnButtonProps = { look: SheetTurnsLook; step: TurnStep; turn: SheetTurn };
