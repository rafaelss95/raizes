import type { BirthOrigin } from '#source/client/family/birth-origin';
import type { Person } from '#source/client/family/family-types';
import { birthOrigin } from '#source/client/family/birth-origin';
import { Country, originCopy } from '#source/client/texts/origin-texts';
import argentina from '#source/client/tree/flags/argentina.svg?inline';
import bahia from '#source/client/tree/flags/bahia.svg?inline';
import brazil from '#source/client/tree/flags/brazil.svg?inline';
import france from '#source/client/tree/flags/france.svg?inline';
import germany from '#source/client/tree/flags/germany.svg?inline';
import goias from '#source/client/tree/flags/goias.svg?inline';
import italy from '#source/client/tree/flags/italy.svg?inline';
import minasGerais from '#source/client/tree/flags/minas-gerais.svg?inline';
import parana from '#source/client/tree/flags/parana.svg?inline';
import portugal from '#source/client/tree/flags/portugal.svg?inline';
import rio from '#source/client/tree/flags/rio.svg?inline';
import saoPaulo from '#source/client/tree/flags/sao-paulo.svg?inline';
import sergipe from '#source/client/tree/flags/sergipe.svg?inline';
import spain from '#source/client/tree/flags/spain.svg?inline';
import tocantins from '#source/client/tree/flags/tocantins.svg?inline';

const flags = {
  [Country.ARGENTINA]: argentina,
  [Country.BRAZIL]: brazil,
  [Country.FRANCE]: france,
  [Country.GERMANY]: germany,
  [Country.ITALY]: italy,
  [Country.PORTUGAL]: portugal,
  [Country.SPAIN]: spain,
} satisfies Record<Country, string>;
const stateFlags: ReadonlyMap<string, string> = new Map([
  ['BA', bahia],
  ['GO', goias],
  ['MG', minasGerais],
  ['PR', parana],
  ['RJ', rio],
  ['SE', sergipe],
  ['SP', saoPaulo],
  ['TO', tocantins],
]);

export function flagPicture({ country, state }: BirthOrigin): string {
  return stateFlags.get(state ?? '') ?? flags[country];
}

export function spokenOrigin(person: Person): string | null {
  const origin = birthOrigin(person);
  return origin == null ? null : originCopy.sentence(origin);
}
