import { areCompanions, areFormerSpouses, partnerIds } from '#source/client/family/relatives';

export enum UnionKind {
  MARRIED = 'married',
  SEPARATED = 'separated',
  UNMARRIED = 'unmarried',
}

export function unionKind(first: string, second: string): UnionKind {
  if (areFormerSpouses(first, second)) {
    return UnionKind.SEPARATED;
  }
  const isMarried = partnerIds(first).includes(second) && !areCompanions(first, second);
  return isMarried ? UnionKind.MARRIED : UnionKind.UNMARRIED;
}
