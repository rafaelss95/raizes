import { countedText } from '@rafaelss95/toolkit/counted-text';

const LIST_END = ' e ';
export const stateNames: ReadonlyMap<string, string> = new Map([
  ['AC', 'Acre'],
  ['AL', 'Alagoas'],
  ['AM', 'Amazonas'],
  ['AP', 'Amapá'],
  ['BA', 'Bahia'],
  ['CE', 'Ceará'],
  ['DF', 'Distrito Federal'],
  ['ES', 'Espírito Santo'],
  ['GO', 'Goiás'],
  ['MA', 'Maranhão'],
  ['MG', 'Minas Gerais'],
  ['MS', 'Mato Grosso do Sul'],
  ['MT', 'Mato Grosso'],
  ['PA', 'Pará'],
  ['PB', 'Paraíba'],
  ['PE', 'Pernambuco'],
  ['PI', 'Piauí'],
  ['PR', 'Paraná'],
  ['RJ', 'Rio de Janeiro'],
  ['RN', 'Rio Grande do Norte'],
  ['RO', 'Rondônia'],
  ['RR', 'Roraima'],
  ['RS', 'Rio Grande do Sul'],
  ['SC', 'Santa Catarina'],
  ['SE', 'Sergipe'],
  ['SP', 'São Paulo'],
  ['TO', 'Tocantins'],
]);
export const mapCopy = {
  allBranches: 'Todos os ramos',
  andMore: (name: string, count: number): string => `${name} e mais ${count}`,
  areaWithoutCity: (name: string): string => `${name}, sem cidade`,
  emptyOffMap: 'Todos têm algum lugar conhecido.',
  emptyPlace: 'Ninguém aqui com estes filtros.',
  era: ([first, last]: YearRange): string => {
    if (Number.isFinite(first)) {
      return Number.isFinite(last) ? `${first} a ${last}` : `${first} em diante`;
    }
    return Number.isFinite(last) ? `Até ${last}` : 'Todas as épocas';
  },
  everything: 'Tudo',
  familyTold: 'segundo a família',
  joined,
  kilometers: (count: number): string => `${count.toLocaleString('pt-BR')} km`,
  ocean: ['Oceano', 'Atlântico'],
  offMap: 'Fora do mapa',
  offMapCount: (count: number): string => `${count} fora do mapa`,
  people: (count: number): string => countedText(count, 'pessoa', 'pessoas'),
  places: 'Lugares',
  placesCount: (count: number): string => countedText(count, 'lugar', 'lugares'),
  plusMore: (name: string, count: number): string => `${name} +${count}`,
  probablePlace: 'lugar provável',
  probablyHere: 'Provavelmente estava aqui',
  undated: 'sem data',
  undatedHeading: 'Têm lugar, mas sem data para esta época',
  unknownHeading: 'Sem lugar conhecido',
  unknownPlace: 'Ainda sem lugar conhecido.',
  withFilters: (text: string): string => `${text} com estes filtros`,
  withoutKnownPlace: (text: string): string => `${text} sem lugar conhecido`,
  years: (first: number, last: number): string =>
    first === last ? String(first) : `${first} a ${last}`,
};

function joined(names: ReadonlyArray<string>): string {
  return [names.slice(0, -1).join(', '), names.at(-1) ?? '']
    .filter((part) => part.length > 0)
    .join(LIST_END);
}

type YearRange = readonly [first: number, last: number];
