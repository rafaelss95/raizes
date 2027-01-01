import type { DateKinds } from '#source/client/family-dates/family-dates';
import { choicesIn } from '#source/client/controls/filter-choices';
import { FilterPanel } from '#source/client/controls/filter-panel';
import { brazilianDay } from '#source/client/family-dates/brazilian-day';
import { knownKinds } from '#source/client/family-dates/family-dates';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { datesCopy, kindNames } from '#source/client/texts/dates-texts';

const kindOrder = [FactKind.BIRTH, FactKind.MARRIAGE, FactKind.BAPTISM, FactKind.DEATH];

export function dateKindFilter(
  current: () => DateKinds,
  change: (kinds: DateKinds) => void,
): FilterPanel {
  return new FilterPanel('dates-kinds', () => {
    const known = knownKinds(brazilianDay(new Date()));
    const kinds = kindOrder.filter((kind) => known.has(kind));
    return [
      {
        choose: (choices): void => {
          change(choices == null ? null : choicesIn(choices, kinds));
        },
        chosen: current,
        hasSearch: false,
        label: datesCopy.kindsLabel,
        name: 'date-kind',
        options: kinds.map((kind) => ({ text: kindNames[kind], value: kind })),
      },
    ];
  });
}
