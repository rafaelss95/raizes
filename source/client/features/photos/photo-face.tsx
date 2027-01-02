import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { PhotoStatus } from '#source/client/features/photos/use-photo-editing';
import { CenteredBody } from '#source/client/design-system/centered-body';
import { FormStatus, StatusTone } from '#source/client/design-system/form';
import { LargeFace } from '#source/client/design-system/large-face';
import { OutsideLink, OutsideLinkLook } from '#source/client/design-system/outside-link';
import { Hint } from '#source/client/design-system/section-heading';
import { Text, TextFont, TextSize, TextWeight } from '#source/client/design-system/typography';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { canChangePhoto, shownPortrait } from '#source/client/photos/person-photos';
import { portraitLine } from '#source/client/photos/portrait-line';
import { photoTexts } from '#source/client/texts/photo-texts';

export function PhotoFace({ person: { id, name }, status }: PhotoFaceProps): ReactNode {
  const hint = canChangePhoto(id) ? photoTexts.privacy : '';
  return (
    <CenteredBody>
      <LargeFace>
        <FamilyMonogram personId={id} />
      </LargeFace>
      <Text font={TextFont.SERIF} size={TextSize.SIZE_20} weight={TextWeight.BOLD}>
        {name}
      </Text>
      <PortraitCredit personId={id} />
      <FormStatus text={status?.text ?? hint} tone={status?.tone ?? StatusTone.QUIET} />
    </CenteredBody>
  );
}

function PortraitCredit({ personId }: PortraitCreditProps): ReactNode {
  const portrait = shownPortrait(personId);
  const line = portrait == null ? null : portraitLine(portrait);
  if (portrait == null || line == null) {
    return null;
  }
  const { address, detail } = portrait;
  return (
    <Hint>
      {detail == null ? line : `${line} ${detail}`}
      {address == null ? null : (
        <>
          {' '}
          <OutsideLink address={address} look={OutsideLinkLook.SOURCE}>
            {photoTexts.seeSource}
          </OutsideLink>
        </>
      )}
    </Hint>
  );
}

type PhotoFaceProps = { person: Person; status: PhotoStatus | null };

type PortraitCreditProps = { personId: string };
