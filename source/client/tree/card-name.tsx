import type { ReactNode } from 'react';
import type { Person } from '#source/client/family/family-types';
import {
  CardLine,
  CardLineKind,
  GivenName,
  MissingSurname,
} from '#source/client/design-system/tree/card-parts';
import { hasOnlyFirstName, splitName } from '#source/client/family/names';
import { widthInLetters } from '#source/client/page/text-width';
import { cardCopy } from '#source/client/texts/card-texts';
import { greatest, least } from '#source/domain/extremes';

export function FullName({ person }: PersonProps): ReactNode {
  const { givenName } = splitName(person);
  const words = givenName.split(' ');
  const lineWidths = [...words.keys()].map((index) => {
    const rest = words.slice(index + 1);
    return Math.max(
      widthInLetters(words.slice(0, index + 1).join(' ')),
      rest.length > 0 ? widthInLetters(rest.join(' ')) : 0,
    );
  });
  const textWidth = greatest(words.map((word) => widthInLetters(word)));
  return (
    <>
      <GivenName twoLineWidth={least(lineWidths).toFixed(2)} width={textWidth.toFixed(2)}>
        {givenName}
      </GivenName>
      <PersonSurname person={person} />
    </>
  );
}

export function PersonSurname({ person }: PersonProps): ReactNode {
  return hasOnlyFirstName(person) ? (
    <MissingSurname>{cardCopy.missingSurname}</MissingSurname>
  ) : (
    <Surname surname={splitName(person).surname} />
  );
}

export function Surname({ surname }: SurnameProps): ReactNode {
  return (
    <CardLine kind={CardLineKind.SURNAME} width={Math.max(1, widthInLetters(surname)).toFixed(2)}>
      {surname}
    </CardLine>
  );
}

type PersonProps = { person: Person };

type SurnameProps = { surname: string };
