import { rememberedByFamily } from '#source/client/family/family-memory';
import { family } from '#source/client/family/family-store';
import { comparePeople } from '#source/client/family/people-list';
import { personOptions } from '#source/client/features/common/person-choices';

export const peopleOptions = rememberedByFamily(() =>
  personOptions(
    family()
      .people.toSorted(comparePeople)
      .map(({ id, name }) => ({ text: name, value: id })),
  ),
);
