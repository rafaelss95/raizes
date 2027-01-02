import type { ReactNode } from 'react';
import type { Family } from '#source/client/family/family-types';
import type { CanopyScene } from '#source/client/tree/canopy-scene';
import type { WorldLook } from '#source/client/tree/world-look';
import { showIn } from '#source/client/app/react-root';
import { WorldDrawing } from '#source/client/design-system/tree/tree-drawing';
import { family } from '#source/client/family/family-store';
import { worldElement } from '#source/client/page/areas';
import { inRem } from '#source/client/page/text-scale';
import { BudButton, VacancyButton } from '#source/client/tree/canopy-buttons';
import { TreeDrawing } from '#source/client/tree/canopy-drawing';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { UnionSign } from '#source/client/tree/couple-signs';
import { LinkTag } from '#source/client/tree/link-tag';
import { PersonCard } from '#source/client/tree/person-card';
import { CardMatch, nearnessOf } from '#source/client/tree/world-look';

const state: WorldState = {
  family: null,
  isHeld: false,
  isStale: false,
  marks: {
    litIds: null,
    matchById: new Map(),
    nearnessByKey: new Map(),
    newBudKeys: new Set(),
    newcomerIds: new Set(),
    selectedId: null,
  },
  scene: null,
};

export function changeMarks(changes: Partial<WorldMarks>): void {
  state.marks = { ...state.marks, ...changes };
  drawSoon();
}

export function currentScene(): CanopyScene | null {
  const isCurrent = currentCanopy() != null && state.family === family();
  return isCurrent ? state.scene : null;
}

export function drawOnce(change: () => void): void {
  if (state.isHeld) {
    change();
    return;
  }
  state.isHeld = true;
  try {
    change();
  } finally {
    state.isHeld = false;
  }
  if (state.isStale) {
    drawSoon();
  }
}

export function setScene(scene: CanopyScene): void {
  Object.assign(state, { family: family(), scene });
  drawSoon();
}

function CanopyWorld({ look }: CanopyWorldProps): ReactNode {
  const { litIds, matchById, nearnessByKey, newBudKeys, newcomerIds, scene, selectedId } = look;
  const { worldHeight, worldWidth } = scene;
  return (
    <>
      <WorldDrawing
        height={inRem(worldHeight)}
        size={`${worldWidth} ${worldHeight}`}
        width={inRem(worldWidth)}
      >
        <TreeDrawing look={look} />
      </WorldDrawing>
      {scene.cards.map(({ key, look: card }) => (
        <PersonCard
          isDimmed={litIds != null && !litIds.has(key)}
          isNew={newcomerIds.has(key)}
          isSelected={selectedId === key}
          key={key}
          look={card}
          match={matchById.get(key) ?? CardMatch.NONE}
          nearness={nearnessOf(nearnessByKey, key)}
        />
      ))}
      {scene.vacancies.map(({ key, look: vacancy }) => (
        <VacancyButton key={key} nearness={nearnessOf(nearnessByKey, key)} vacancy={vacancy} />
      ))}
      {scene.unionMarks.map(({ key, look: mark }) => (
        <UnionSign key={key} mark={mark} nearness={nearnessOf(nearnessByKey, key)} />
      ))}
      {scene.tags.map(({ key, look: tag }) => (
        <LinkTag key={key} look={tag} nearness={nearnessOf(nearnessByKey, key)} />
      ))}
      {scene.buds.map(({ key, look: bud }) => (
        <BudButton
          isNew={newBudKeys.has(key)}
          key={key}
          look={bud}
          nearness={nearnessOf(nearnessByKey, key)}
        />
      ))}
    </>
  );
}

function drawSoon(): void {
  const scene = currentScene();
  state.isStale = true;
  if (state.isHeld || scene == null) {
    return;
  }
  state.isStale = false;
  showIn(worldElement(), <CanopyWorld look={{ ...state.marks, scene }} />);
}

type CanopyWorldProps = { look: WorldLook };

type WorldMarks = Omit<WorldLook, 'scene'>;

type WorldState = {
  family: Family | null;
  isHeld: boolean;
  isStale: boolean;
  marks: WorldMarks;
  scene: CanopyScene | null;
};
