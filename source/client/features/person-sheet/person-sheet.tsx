import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { Marriage } from '#source/client/family/marriages';
import type { LinkActions } from '#source/client/features/common/link-actions';
import { pageAction } from '#source/client/app/page-actions';
import { SideSheet } from '#source/client/design-system/side-sheet';
import {
  childrenOutsideMarriages,
  marriagesOf,
  marriagesOutsideList,
} from '#source/client/family/marriages';
import { detailsOutsideMarriages } from '#source/client/family/told-marriages';
import { GlossaryArea } from '#source/client/features/common/glossary-area';
import { LinkActionsProvider } from '#source/client/features/common/link-actions';
import { AncestorNumberLines } from '#source/client/features/person-sheet/ancestor-lines';
import { ConfidenceLines } from '#source/client/features/person-sheet/confidence-lines';
import { DoubtLines } from '#source/client/features/person-sheet/doubt-lines';
import { FiliationLine } from '#source/client/features/person-sheet/filiation-line';
import { GodchildLine } from '#source/client/features/person-sheet/godparent-lines';
import { HandwritingStrip } from '#source/client/features/person-sheet/handwriting-strip';
import { KinshipLine } from '#source/client/features/person-sheet/kinship-lines';
import { LevelMovesLine } from '#source/client/features/person-sheet/level-moves-line';
import {
  LifeLines,
  OtherPlacesLine,
  TextLines,
} from '#source/client/features/person-sheet/life-lines';
import { MarriageLines } from '#source/client/features/person-sheet/marriage-lines';
import { PaperGroup } from '#source/client/features/person-sheet/paper-group';
import {
  ChildrenLine,
  KnownParentLines,
  ParentLines,
  PartnerLines,
  SiblingLines,
  TwinLine,
} from '#source/client/features/person-sheet/relative-lines';
import { SheetActions } from '#source/client/features/person-sheet/sheet-actions';
import { SheetHead } from '#source/client/features/person-sheet/sheet-head';
import { isClosedToGuest } from '#source/client/panel/closed-person';
import { isToldInFact } from '#source/client/panel/fact-lines';
import { notesOutsideParentage } from '#source/client/panel/weak-parentage';
import { panelCopy } from '#source/client/texts/panel-texts';

export function PersonSheet({ person }: PersonSheetProps): ReactNode {
  const { id } = person;
  const actions = useMemo<LinkActions>(
    () => ({
      openDocument: (documentId): void => pageAction('openDocument')(documentId, { personId: id }),
      openPerson: (personId): void => pageAction('openPerson')(personId),
    }),
    [id],
  );
  return (
    <LinkActionsProvider value={actions}>
      <SheetHead person={person} />
      <SideSheet.Body>
        <GlossaryArea>
          <HandwritingStrip person={person} />
          <PersonLines person={person} />
          <PaperGroup person={person} />
        </GlossaryArea>
      </SideSheet.Body>
      <SheetActions personId={id} />
    </LinkActionsProvider>
  );
}

function FirstLines({ marriages, person }: MarriedPersonProps): ReactNode {
  if (isClosedToGuest(person)) {
    return <KnownParentLines person={person} />;
  }
  return (
    <>
      <KinshipLine personId={person.id} />
      <AncestorNumberLines personId={person.id} />
      <LifeLines hasMarriageFact={marriages.length === 0} person={person} />
      <ParentLines person={person} />
      <ConfidenceLines person={person} />
      <LevelMovesLine person={person} />
      <FiliationLine person={person} />
    </>
  );
}

function LastLines({ marriages, person }: MarriedPersonProps): ReactNode {
  const details = detailsOutsideMarriages(person, marriages.length > 0);
  return (
    <>
      <TextLines label={panelCopy.notes} texts={notesOutsideParentage(person)} />
      {details.map((detail, index) =>
        isToldInFact(person, detail) ? null : (
          <TextLines
            key={`${String(index)} ${detail.label}`}
            label={detail.label}
            texts={[detail.text]}
          />
        ),
      )}
      <OtherPlacesLine person={person} />
    </>
  );
}

function PersonLines({ person }: PersonSheetProps): ReactNode {
  const marriages = marriagesOf(person);
  return (
    <>
      <FirstLines marriages={marriages} person={person} />
      <DoubtLines person={person} />
      {marriages.length === 0 ? (
        <PartnerLines person={person} />
      ) : (
        <MarriageLines marriages={marriages} />
      )}
      {marriagesOutsideList(person, marriages).map(({ text }) => (
        <TextLines key={text} label={panelCopy.marriage} texts={[text]} />
      ))}
      <ChildrenLine ids={childrenOutsideMarriages(person, marriages)} />
      <TwinLine person={person} />
      <SiblingLines person={person} />
      <GodchildLine person={person} />
      <LastLines marriages={marriages} person={person} />
    </>
  );
}

type MarriedPersonProps = { marriages: ReadonlyArray<Marriage>; person: Person };

type PersonSheetProps = { person: Person };
