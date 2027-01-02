import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import { canEditPerson } from '#source/client/access/edit-right';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { CloseIcon, PencilIcon } from '#source/client/design-system/icon';
import { TallCross } from '#source/client/design-system/sheet-marks';
import { SheetButtonPlace, SideSheet } from '#source/client/design-system/side-sheet';
import { InlineFlower } from '#source/client/design-system/tree/flower';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { kinshipWithName } from '#source/client/family/kinship';
import { hasOnlyFirstName } from '#source/client/family/names';
import { AdminLock } from '#source/client/features/common/admin-lock';
import { SheetPhoto } from '#source/client/features/person-sheet/sheet-photo';
import { cousinExplanation } from '#source/client/kinship-window/kinship-sentence';
import { inRem } from '#source/client/page/text-scale';
import { birthdayText } from '#source/client/panel/birthday-text';
import { shownPortrait } from '#source/client/photos/person-photos';
import { portraitLine } from '#source/client/photos/portrait-line';
import { cardCopy } from '#source/client/texts/card-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const FLOWER_SIZE_IN_PIXELS = 17;

export function SheetHead({ person }: SheetHeadProps): ReactNode {
  const { id, isDeceased, name } = person;
  const explanation = cousinExplanation(id, viewState.rootId);
  const portrait = shownPortrait(id);
  const credit = portrait == null ? null : portraitLine(portrait);
  return (
    <SideSheet.Head buttons={<HeadButtons personId={id} />} face={<SheetPhoto person={person} />}>
      <SideSheet.Name mark={isDeceased === true ? <TallCross /> : null}>{name}</SideSheet.Name>
      {hasOnlyFirstName(person) ? (
        <SideSheet.Role part="missing-surname">{cardCopy.missingSurname}</SideSheet.Role>
      ) : null}
      <SheetRole person={person} />
      {explanation == null ? null : <SideSheet.Role>{explanation}.</SideSheet.Role>}
      {credit == null ? null : <SideSheet.Role part="portrait-credit">{credit}</SideSheet.Role>}
    </SideSheet.Head>
  );
}

function HeadButtons({ personId }: HeadButtonsProps): ReactNode {
  return (
    <>
      {canEditPerson(personId) ? (
        <SideSheet.Button
          icon={PencilIcon}
          label={panelCopy.edit}
          onPress={() => pageAction('openEdit')(personId)}
          part="edit-from-panel"
          place={SheetButtonPlace.EDGE}
        >
          <AdminLock />
        </SideSheet.Button>
      ) : null}
      <SideSheet.Button
        icon={CloseIcon}
        label={panelCopy.close}
        onPress={() => pageAction('leavePanel')()}
        part="close-panel"
      />
    </>
  );
}

function SheetRole({ person }: SheetHeadProps): ReactNode {
  const role = kinshipWithName(viewState.rootId, person.id);
  return (
    <SideSheet.Role>
      {isBirthdayToday(person.id) ? (
        <>
          <InlineFlower moment={100} size={inRem(FLOWER_SIZE_IN_PIXELS)} />
          {role}
          {birthdayText(person)}
        </>
      ) : (
        role
      )}
    </SideSheet.Role>
  );
}

type HeadButtonsProps = { personId: string };

type SheetHeadProps = { person: Person };
