import type { ReactNode } from 'react';
import type { CardLook } from '#source/client/tree/card-look';
import {
  CardAvatar,
  CardLine,
  CardLineKind,
  YearsText,
} from '#source/client/design-system/tree/card-parts';
import { isBirthdayToday } from '#source/client/family/birthday-today';
import { cardYears } from '#source/client/family/card-dates';
import { initials } from '#source/client/family/names';
import { twinWord } from '#source/client/family/twins';
import { CrossText } from '#source/client/features/common/cross-text';
import { widthInLetters } from '#source/client/page/text-width';
import { photoAddress } from '#source/client/photos/person-photos';
import { treeCopy } from '#source/client/texts/tree-texts';
import { twinTexts } from '#source/client/texts/twin-texts';
import { Bloom } from '#source/client/tree/birthday-flower';
import { CardDot } from '#source/client/tree/card-dot';
import { CardKinMarks } from '#source/client/tree/card-kin-marks';
import { FullName } from '#source/client/tree/card-name';
import { OriginFlag } from '#source/client/tree/origin-flag';

const LONGEST_KINSHIP_LENGTH = 12;

export function PlaqueContents({ look }: PlaqueContentsProps): ReactNode {
  const { person } = look;
  const kinship = kinshipOnCard(look);
  const years = cardYears(person);
  return (
    <>
      <CardKinMarks person={person} />
      <OriginFlag person={person} />
      <CardAvatar letters={initials(person.name)} photo={photoAddress(person.id)} />
      <CardLine kind={CardLineKind.KINSHIP} width={textWidth(kinship)}>
        {kinship}
      </CardLine>
      <FullName person={person} />
      <CardLine kind={CardLineKind.YEARS} width={textWidth(years)}>
        <CardDot person={person} />
        <YearsText>
          <CrossText text={years} />
        </YearsText>
      </CardLine>
      {isBirthdayToday(person.id) ? <Bloom /> : null}
    </>
  );
}

function kinshipOnCard({ kinship, person }: CardLook): string {
  const twin = twinWord(person.id);
  const isLong = kinship.length > LONGEST_KINSHIP_LENGTH;
  const shortKinship = isLong ? treeCopy.shortPartner(kinship) : kinship;
  return twin == null ? shortKinship : twinTexts.onCard(shortKinship, twin);
}

function textWidth(text: string): string {
  return widthInLetters(text).toFixed(2);
}

type PlaqueContentsProps = { look: CardLook };
