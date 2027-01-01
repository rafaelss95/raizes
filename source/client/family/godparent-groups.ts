import type { Godparent } from '#source/client/family/family-types';
import { godparentName } from '#source/client/family/godparents';
import { areSpouses } from '#source/client/family/relatives';
import { godparentTexts, godparentWithRemark } from '#source/client/texts/godparent-texts';

export function godparentGroups(
  godparents: ReadonlyArray<Godparent>,
): ReadonlyArray<GodparentGroup> {
  return godparents.flatMap((godparent, index): ReadonlyArray<GodparentGroup> => {
    const partner = partnerAmong(godparent, godparents);
    if (partner == null) {
      return [{ isCouple: false, members: [godparent] }];
    }
    return godparents.indexOf(partner) < index
      ? []
      : [{ isCouple: true, members: [withoutSpouse(godparent), withoutSpouse(partner)] }];
  });
}

export function godparentWithSpouse(
  godparent: Godparent,
  godparents: ReadonlyArray<Godparent>,
): Godparent {
  const partner = partnerAmong(godparent, godparents);
  return partner == null ? godparent : { ...godparent, spouse: godparentName(partner) };
}

export function groupText({ isCouple, members }: GodparentGroup): string {
  const names = members
    .map((member) => godparentWithRemark(godparentName(member), member))
    .join(godparentTexts.and);
  return isCouple ? `${names} (${godparentTexts.coupleInText})` : names;
}

function areCouple(first: Godparent, second: Godparent): boolean {
  return (
    first.spouse === godparentName(second) ||
    second.spouse === godparentName(first) ||
    areSpousesInTree(first, second)
  );
}

function areSpousesInTree(
  { personId: firstId }: Godparent,
  { personId: secondId }: Godparent,
): boolean {
  return firstId != null && secondId != null && areSpouses(firstId, secondId);
}

function partnerAmong(
  godparent: Godparent,
  godparents: ReadonlyArray<Godparent>,
): Godparent | null {
  return godparents.find((other) => other !== godparent && areCouple(godparent, other)) ?? null;
}

function withoutSpouse(godparent: Godparent): Godparent {
  const copy = { ...godparent };
  delete copy.spouse;
  return copy;
}

export type GodparentGroup = { isCouple: boolean; members: ReadonlyArray<Godparent> };
