import type { Kinship } from '#source/client/texts/kinship-words';
import { KinLine } from '#source/client/family/kin-couples';
import { capitalized, listedText } from '#source/client/texts/joined-text';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipInSentence } from '#source/client/texts/kinship-words';

export const kinCoupleTexts = {
  coupleOfCousins: 'Casal de primos',
  coupleOfRelatives: 'Casal de parentes',
  cousins: (isEveryoneFemale: boolean, degree: number): string => {
    const cousins = isEveryoneFemale ? 'primas' : 'primos';
    return degree === 1 ? cousins : kinshipCopy.withDegree(cousins, degree);
  },
  licensePattern: /[^.]*licença da Igreja[^.]*\./u,
  ofAncestors: (names: ReadonlyArray<string>, isCouple: boolean): string =>
    `${isCouple ? 'do casal' : 'de'} ${listedText(names)}`,
  relatives: (first: Kinship, second: Kinship): string =>
    `${kinshipInSentence(first)} e ${kinshipInSentence(second)}`,
  seeRecord: 'Ver o registro',
  sentence: ({ ancestors, descents, isPast, isProbable, kinship }: KinSentence): string => {
    const verb = isPast ? 'era' : 'é';
    const told = descents.map(({ name, word }) => `${name} ${verb} ${kinshipInSentence(word)}`);
    const ending =
      kinship == null ? '' : `, ou seja, os dois ${isPast ? 'eram' : 'são'} ${kinship}`;
    return `${capitalized(`${isProbable ? 'provavelmente ' : ''}${listedText(told)}`)} ${ancestors}${ending}.`;
  },
  sentenceOfBoth: ({ ancestors, isPast, isProbable, kinship, word }: BothSentence): string =>
    `${isProbable ? 'Provavelmente os' : 'Os'} dois ${isPast ? 'eram' : 'são'} ${kinshipInSentence(word)} ${ancestors}, ou seja, ${kinship}.`,
  signNotes: {
    [KinLine.CONFIRMED]: ' (parentes)',
    [KinLine.NONE]: '',
    [KinLine.PROBABLE]: ' (provavelmente parentes)',
  } satisfies Record<KinLine, string>,
};

type BothSentence = KinState & SharedDescent;

type Descent = { name: string; word: Kinship };

type GivenDescents = { descents: ReadonlyArray<Descent>; kinship: string | null };

type KinSentence = GivenDescents & KinState;

type KinState = { ancestors: string; isPast: boolean; isProbable: boolean };

type SharedDescent = { kinship: string; word: Kinship };
