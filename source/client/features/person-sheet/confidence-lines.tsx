import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { LinkLevel } from '#source/client/family/link-level';
import { canEditPerson } from '#source/client/access/edit-right';
import { pageAction } from '#source/client/app/page-actions';
import { Button, ButtonSize } from '#source/client/design-system/button';
import { linkDoubt, siblingNote } from '#source/client/family/link-doubt';
import { weakSiblingLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { weakestOf } from '#source/client/family/path-level';
import { AdminLock } from '#source/client/features/common/admin-lock';
import { ExplainedLevel } from '#source/client/features/common/level-guide';
import { DoubtReasons, Parentage } from '#source/client/features/common/parentage';
import { SheetLine } from '#source/client/features/person-sheet/sheet-line';
import { weakerLevel, weakSiblings } from '#source/client/panel/weak-parentage';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { listedText } from '#source/client/texts/joined-text';

export function ConfidenceLines({ person }: ConfidenceLinesProps): ReactNode {
  const level = weakerLevel(person.id);
  const note = siblingNote(person);
  const siblings = weakSiblings(person.id);
  return (
    <>
      {level == null ? null : <ParentageLine level={level} person={person} />}
      {note == null || siblings.length === 0 ? null : (
        <SiblingDoubtLine note={note} personId={person.id} siblings={siblings} />
      )}
    </>
  );
}

function ParentageLine({ level, person }: ParentageLineProps): ReactNode {
  return (
    <SheetLine label={confidenceTexts.parents}>
      <Parentage level={level} person={person} />
      {linkDoubt(person) == null ? null : <UnlinkButton personId={person.id} />}
    </SheetLine>
  );
}

function SiblingDoubtLine({ note, personId, siblings }: SiblingDoubtLineProps): ReactNode {
  const names = listedText(siblings.map((id) => firstName(id)));
  const level = weakestOf(siblings.flatMap((id) => weakSiblingLevel(personId, id) ?? []));
  const words = confidenceTexts.siblingLevel(names, confidenceTexts.levels[level]);
  return (
    <SheetLine label={confidenceTexts.siblings}>
      <ExplainedLevel level={level} personId={personId} words={words} />
      <DoubtReasons doubt={confidenceTexts.doubtIn(note)} />
      <UnlinkButton personId={personId} />
    </SheetLine>
  );
}

function UnlinkButton({ personId }: UnlinkButtonProps): ReactNode {
  return canEditPerson(personId) ? (
    <Button
      onPress={() => pageAction('openUnlink')(personId)}
      part="unlink-from-panel"
      size={ButtonSize.TALL}
    >
      {confidenceTexts.unlink}
      <AdminLock />
    </Button>
  ) : null;
}

type ConfidenceLinesProps = { person: Person };

type ParentageLineProps = { level: LinkLevel; person: Person };

type SiblingDoubtLineProps = { note: string; personId: string; siblings: ReadonlyArray<string> };

type UnlinkButtonProps = { personId: string };
