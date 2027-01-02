import type { ReactNode } from 'react';
import { useEffect, useMemo } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { ChangedPerson, LevelDay } from '#source/client/levels/level-days';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useFamily } from '#source/client/app/use-page-state';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { GrowingList } from '#source/client/design-system/growing-list';
import { MoveDirection, MoveRows } from '#source/client/design-system/move-rows';
import { PinnedSection } from '#source/client/design-system/section-heading';
import { WindowHeight } from '#source/client/design-system/window';
import { LevelMove } from '#source/client/family/level-moves';
import { PageWindow } from '#source/client/features/common/page-window';
import { changedPerson, levelDays } from '#source/client/levels/level-days';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { windowTitles } from '#source/client/texts/window-titles';

const directions = {
  [LevelMove.DOWN]: MoveDirection.DOWN,
  [LevelMove.UP]: MoveDirection.UP,
} satisfies Record<LevelMove, MoveDirection>;

export function LevelChangesScreen({ onClose }: ScreenProps): ReactNode {
  useFamily();
  const days = levelDays();
  useEffect(() => pageAction('seeNews')(WindowName.LEVEL_CHANGES), []);
  return (
    <PageWindow height={WindowHeight.STEADY} title={windowTitles.levelChanges}>
      {days.length === 0 ? (
        <EmptyState
          hint={levelMoveTexts.emptyHint}
          picture={EmptyPicture.LEAF}
          title={levelMoveTexts.empty}
        />
      ) : (
        <ChangedPeople days={days} onLeave={onClose} />
      )}
    </PageWindow>
  );
}

function ChangedPeople({ days, onLeave }: ChangedPeopleProps): ReactNode {
  const sections = useMemo(() => days.map((day) => sectionOf(day, onLeave)), [days, onLeave]);
  return <GrowingList sections={sections} />;
}

function personRow(person: ChangedPerson, onLeave: () => void): ReactNode {
  const { id, move, name, reasons, role, steps } = person;
  return (
    <MoveRows.Row
      detail={role}
      direction={directions[move]}
      key={id}
      onPress={() => {
        onLeave();
        pageAction('openPerson')(id);
      }}
      reasons={reasons}
      steps={steps}
      title={name}
    />
  );
}

function sectionOf({ day, people }: LevelDay, onLeave: () => void): GrowingSection {
  return {
    frame: (rows): ReactNode => (
      <PinnedSection count={String(people.length)} title={day}>
        <MoveRows.Root>{rows}</MoveRows.Root>
      </PinnedSection>
    ),
    key: day,
    rows: people.flatMap((steps) => {
      const [first] = steps;
      return first == null
        ? []
        : [(): ReactNode => personRow(changedPerson(first, steps), onLeave)];
    }),
  };
}

type ChangedPeopleProps = { days: ReadonlyArray<LevelDay>; onLeave: () => void };
