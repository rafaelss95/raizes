import { countedText } from '@rafaelss95/toolkit/counted-text';
import { MaritalStatus } from '#source/client/family/document-record';
import { listedText } from '#source/client/texts/stories-texts';

export const PART_OF_YEAR_PATTERN = /\b(?:dias?|me[sz]|me[sz]es)\b/u;
const WORK_LABEL_PATTERN = /^(?:Cargo|Posto|Profiss)/u;
const maritalStatuses = {
  [MaritalStatus.MARRIED]: ['Casado.', 'Casada.'],
  [MaritalStatus.SINGLE]: ['Solteiro.', 'Solteira.'],
  [MaritalStatus.WIDOWED]: ['Viúvo.', 'Viúva.'],
} as const satisfies Record<MaritalStatus, readonly [string, string]>;
export const numberWords = {
  tens: [
    [],
    [],
    ['vinte', 'vente'],
    ['trinta'],
    ['quarenta'],
    ['cinquenta', 'cincoenta'],
    ['sessenta'],
    ['setenta'],
    ['oitenta'],
    ['noventa'],
  ],
  units: [
    [],
    ['um'],
    ['dois'],
    ['tres'],
    ['quatro'],
    ['cinco', 'cenco'],
    ['seis', 'ceis'],
    ['sete'],
    ['oito'],
    ['nove'],
    ['dez'],
    ['onze'],
    ['doze'],
    ['treze'],
    ['catorze', 'quatorze'],
    ['quinze'],
    ['dezesseis', 'dezeseis'],
    ['dezessete', 'dezesete'],
    ['dezoito', 'desoito'],
    ['dezenove'],
  ],
} as const;
export const occupationNames: Readonly<Record<string, string>> = {
  agricultor: 'Agricultor',
  agricultora: 'Agricultora',
  barbeiro: 'Barbeiro',
  comerciario: 'Empregado no comércio',
  commerciante: 'Comerciante',
  costureira: 'Costureira',
  'fazendeiros de cafe': 'Fazendeiro de café',
  'func. bancario': 'Bancário',
  grafico: 'Gráfico',
  jornaleiro: 'Jornaleiro, trabalhador pago por dia',
  lavrador: 'Lavrador',
  lavradora: 'Lavradora',
  modista: 'Modista',
  sapateiro: 'Sapateiro',
};
const plainKinds: Readonly<Record<string, string>> = {
  'Habilitação de genere': 'processo para ser padre',
  'Lista nominativa': 'lista de moradores',
  Proclamas: 'edital de casamento',
};
export const recordedFactsTexts = {
  bornAround: ({ age, birthYear, document, place }: AroundBirth): string =>
    `Por volta de ${String(birthYear)}${place == null ? '' : `, natural ${place}`} (${document}, com a idade de ${countedText(age, 'ano', 'anos')})`,
  fromDocument: (kind: string, year: string): string =>
    `${plainKinds[kind] ?? kind.toLowerCase()} de ${year}`,
  isWork: (label: string): boolean => WORK_LABEL_PATTERN.test(label),
  native: (place: string, document: string): string => `Natural ${place} (${document})`,
  parents: (names: ReadonlyArray<string>, date: string | null): string =>
    [
      names.length === 0 ? [] : `Pais: ${listedText(names)}.`,
      date == null ? [] : `Batismo em ${date}.`,
    ]
      .flat()
      .join(' '),
  wasDead: (date: string, document: string, isFemale: boolean): string =>
    `Antes de ${date} (já ${isFemale ? 'falecida' : 'falecido'}: ${document})`,
  workIn: (year: string): string => `Profissão em ${year}`,
  workText: (work: string, document: string): string => `${work} (${document}).`,
};

export function maritalStatusText(status: MaritalStatus, isFemale: boolean): string {
  const [ofMan, ofWoman] = maritalStatuses[status];
  return isFemale ? ofWoman : ofMan;
}

type AroundBirth = { age: number; birthYear: number; document: string; place: string | null };
