import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { CardLook } from '#source/client/tree/card-look';
import { CardAvatar, CardLine, CardLineKind } from '#source/client/design-system/tree/card-parts';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { cardYears, shortCardYears } from '#source/client/family/card-dates';
import { initials, splitName } from '#source/client/family/names';
import { twinWord } from '#source/client/family/twins';
import { CrossText } from '#source/client/features/common/cross-text';
import { photoAddress } from '#source/client/photos/person-photos';
import { BirthdayFlowers } from '#source/client/tree/birthday-flower';
import { isRootRole } from '#source/client/tree/canopy-items';
import { isMiniLevel } from '#source/client/tree/canopy-measures';
import { CanopySide } from '#source/client/tree/canopy-types';
import { CardKinMarks } from '#source/client/tree/card-kin-marks';
import { PersonSurname, Surname } from '#source/client/tree/card-name';
import { OriginFlag } from '#source/client/tree/origin-flag';

const ROOT_COLOR = 'var(--text)';
const sideColors = {
  [CanopySide.FATHER]: 'var(--father-side)',
  [CanopySide.MOTHER]: 'var(--mother-side)',
  [CanopySide.ROOT]: '#57606a',
} satisfies Record<CanopySide, string>;
const miniFlowers = [{ moment: 300, size: 13, x: '84%', y: '14%' }];
const flowers = [
  { moment: 300, size: 20, x: '84%', y: '14%' },
  { moment: 420, size: 13, x: '100%', y: '38%' },
  { moment: 520, size: 12, x: '60%', y: '-3%' },
];

export function PointContents({ look }: PointContentsProps): ReactNode {
  const { person, placed } = look;
  const { givenName, surname } = splitName(person);
  const isMini = isMiniLevel(placed.level);
  const [firstWord = ''] = givenName.split(' ');
  return (
    <>
      <CardKinMarks person={person} />
      <OriginFlag person={person} />
      <CardAvatar
        color={isRootRole(placed.role) ? ROOT_COLOR : sideColors[placed.side]}
        letters={initials(person.name)}
        photo={photoAddress(person.id)}
      >
        {isBirthdayToday(person.id) ? (
          <BirthdayFlowers places={isMini ? miniFlowers : flowers} />
        ) : null}
      </CardAvatar>
      <CardLine kind={CardLineKind.GIVEN_NAME}>{firstWord}</CardLine>
      {isMini ? (
        <>
          <Surname surname={surname.split(' ').at(-1) ?? ''} />
          <YearsLine text={shortCardYears(person)} />
        </>
      ) : (
        <>
          <PersonSurname person={person} />
          <FullYears person={person} />
        </>
      )}
    </>
  );
}

function FullYears({ person }: FullYearsProps): ReactNode {
  const twin = twinWord(person.id);
  return (
    <>
      <YearsLine text={cardYears(person)} />
      {twin == null ? null : <CardLine kind={CardLineKind.YEARS}>{twin}</CardLine>}
    </>
  );
}

function YearsLine({ text }: YearsLineProps): ReactNode {
  return (
    <CardLine kind={CardLineKind.YEARS}>
      <CrossText text={text} />
    </CardLine>
  );
}

type FullYearsProps = { person: Person };

type PointContentsProps = { look: CardLook };

type YearsLineProps = { text: string };
