import type { Kinship } from '#source/client/texts/kinship-words';
import { KinLine } from '#source/client/family/kin-couples';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipInSentence } from '#source/client/texts/kinship-words';

export const kinCoupleTexts = {
  both: (isPast: boolean, kinship: Kinship): string =>
    `os dois ${isPast ? 'eram' : 'são'} ${kinshipInSentence(kinship)} de`,
  coupleOfCousins: 'Casal de primos',
  coupleOfRelatives: 'Casal de parentes',
  cousins: (isEveryoneFemale: boolean, degree: number): string => {
    const cousins = isEveryoneFemale ? 'primas' : 'primos';
    return degree === 1 ? cousins : kinshipCopy.withDegree(cousins, degree);
  },
  each: ([first, firstKinship]: NamedKinship, [second, secondKinship]: NamedKinship): string =>
    `${first}, ${kinshipInSentence(firstKinship)}, e ${second}, ${kinshipInSentence(secondKinship)} de`,
  label: 'Parentesco do casal',
  licensePattern: /[^.]*licença da Igreja[^.]*\./u,
  relatives: (first: Kinship, second: Kinship): string =>
    `${kinshipInSentence(first)} e ${kinshipInSentence(second)}`,
  seeRecord: 'Ver o registro',
  sentence: ({ names, ...state }: KinSentence): string => `${names} ${stateText(state)}`,
  sentenceAlone: (state: KinState): string => {
    const text = stateText(state);
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
  },
  signNotes: {
    [KinLine.CONFIRMED]: ' (parentes)',
    [KinLine.NONE]: '',
    [KinLine.PROBABLE]: ' (provavelmente parentes)',
  } satisfies Record<KinLine, string>,
};

function stateText({ descent, isPast, isProbable, kinship }: KinState): string {
  return `${isProbable ? 'provavelmente ' : ''}${isPast ? 'eram' : 'são'} ${kinship}: ${descent}`;
}

type KinNames = { names: string };

type KinSentence = KinNames & KinState;

export type KinState = { descent: string; isPast: boolean; isProbable: boolean; kinship: string };

type NamedKinship = readonly [string, Kinship];
