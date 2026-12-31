import { stateNames } from '#source/client/texts/map-texts';

const ORIGIN_LABEL_PATTERN = /origem/iu;
const PROBABLE_NOTE = ' (provável)';
const SEPARATOR = ', ';
export enum Country {
  ARGENTINA = 'Argentina',
  BRAZIL = 'Brasil',
  FRANCE = 'França',
  GERMANY = 'Alemanha',
  ITALY = 'Itália',
  PORTUGAL = 'Portugal',
  SPAIN = 'Espanha',
}

export const originCopy = {
  isOriginLabel: (label: string): boolean => ORIGIN_LABEL_PATTERN.test(label),
  sentence: ({ country, isProbable, state }: OriginWords): string => {
    const place = [stateNames.get(state ?? '') ?? [], country].flat().join(SEPARATOR);
    return `Origem: ${place}${isProbable ? PROBABLE_NOTE : ''}`;
  },
  shortName: ({ country, state }: OriginWords): string => stateNames.get(state ?? '') ?? country,
  stateIn: (text: string): string | null => {
    const [code = null] = [...stateNames].find((names) => names.includes(text)) ?? [];
    return code;
  },
};

type OriginWords = { country: Country; isProbable: boolean; state: string | null };
