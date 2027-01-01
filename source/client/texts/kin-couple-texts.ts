import type { Kinship } from '#source/client/texts/kinship-words';
import { KinLine } from '#source/client/family/kin-couples';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipInSentence } from '#source/client/texts/kinship-words';

export const kinCoupleTexts = {
  both: (isPast: boolean, kinship: Kinship): string =>
    `os dois ${isPast ? 'eram' : 'são'} ${kinshipInSentence(kinship)} de`,
  cousins: (isEveryoneFemale: boolean, degree: number): string => {
    const cousins = isEveryoneFemale ? 'primas' : 'primos';
    return degree === 1 ? cousins : kinshipCopy.withDegree(cousins, degree);
  },
  each: ([first, firstKinship]: NamedKinship, [second, secondKinship]: NamedKinship): string =>
    `${first}, ${kinshipInSentence(firstKinship)}, e ${second}, ${kinshipInSentence(secondKinship)} de`,
  label: 'Parentesco do casal',
  relatives: (first: Kinship, second: Kinship): string =>
    `${kinshipInSentence(first)} e ${kinshipInSentence(second)}`,
  sentence: ({ descent, isPast, isProbable, kinship, names }: KinSentence): string =>
    `${names} ${isProbable ? 'provavelmente ' : ''}${isPast ? 'eram' : 'são'} ${kinship}: ${descent}`,
  signNotes: {
    [KinLine.CONFIRMED]: ' (parentes)',
    [KinLine.NONE]: '',
    [KinLine.PROBABLE]: ' (provavelmente parentes)',
  } satisfies Record<KinLine, string>,
};

type KinSentence = {
  descent: string;
  isPast: boolean;
  isProbable: boolean;
  kinship: string;
  names: string;
};

type NamedKinship = readonly [string, Kinship];
