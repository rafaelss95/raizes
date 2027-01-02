import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import type { FilterField } from '#source/client/controls/filter-panel';
import type { DateFilter } from '#source/client/family-dates/family-dates';
import { isGuestPage } from '#source/client/app/guest-page';
import { pageAction } from '#source/client/app/page-actions';
import { useFamily } from '#source/client/app/use-page-state';
import { choicesIn } from '#source/client/controls/filter-choices';
import { Button, ButtonRow } from '#source/client/design-system/button';
import { EntranceScope } from '#source/client/design-system/entrance';
import { LeafShower } from '#source/client/design-system/falling-leaf';
import { CalendarPageIcon, HourglassIcon } from '#source/client/design-system/icon';
import { Stack } from '#source/client/design-system/layout';
import { Tabs } from '#source/client/design-system/tabs';
import { Text, TextWeight } from '#source/client/design-system/typography';
import { WindowHeight } from '#source/client/design-system/window';
import { WindowOpener } from '#source/client/design-system/window-opener';
import { brazilianToday } from '#source/client/family-dates/brazilian-day';
import {
  chosenGroup,
  chosenKinds,
  DateGroup,
  everyDate,
  knownKinds,
} from '#source/client/family-dates/family-dates';
import { shownDates } from '#source/client/family-dates/shown-dates';
import { FilterFields } from '#source/client/features/common/filter-fields';
import { PageWindow } from '#source/client/features/common/page-window';
import { FamilyDateList } from '#source/client/features/family-dates/date-list';
import { showerLeaves } from '#source/client/motion/falling-leaves';
import { FactKind } from '#source/client/scenes/timeline/timeline-facts';
import { datesCopy, groupNames, kindNames } from '#source/client/texts/dates-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const LEAF_COUNT = 42;
const groupOrder = [DateGroup.ALL, DateGroup.BIRTHDAYS, DateGroup.ANCESTORS];
const kindOrder = [FactKind.BIRTH, FactKind.MARRIAGE, FactKind.BAPTISM, FactKind.DEATH];
const leaves = showerLeaves(LEAF_COUNT);

export function DatesScreen(): ReactNode {
  useFamily();
  const now = useMemo(() => brazilianToday(), []);
  const [filter, setFilter] = useState(everyDate);
  const hasLeaves = useMemo(() => shownDates(now, everyDate).birthdays.length > 0, [now]);
  const filterKey = [filter.group, ...(filter.kinds ?? [])].join(' ');
  return (
    <PageWindow
      foot={isGuestPage() ? null : <CalendarOpener />}
      height={WindowHeight.STEADY}
      listKey={filterKey}
      title={pageCopy.dates}
      top={
        <Stack>
          <WindowOpener icon={HourglassIcon} onPress={() => pageAction('openTimeline')()}>
            {pageCopy.timelineOpener}
          </WindowOpener>
          <Tabs
            chosen={filter.group}
            label={datesCopy.groupsLabel}
            onChoose={(group) => setFilter(chosenGroup(group))}
            tabs={groupOrder.map((group) => ({ label: groupNames[group], value: group }))}
          />
          <KindFields filter={filter} now={now} onChange={setFilter} />
          {hasLeaves ? <LeafShower leaves={leaves} /> : null}
        </Stack>
      }
    >
      <EntranceScope>
        <FamilyDateList filter={filter} key={filterKey} now={now} />
      </EntranceScope>
    </PageWindow>
  );
}

function CalendarOpener(): ReactNode {
  return (
    <ButtonRow>
      <Button icon={CalendarPageIcon} onPress={() => pageAction('openCalendar')()}>
        <Text weight={TextWeight.SEMIBOLD}>{pageCopy.addCalendar}</Text>
      </Button>
    </ButtonRow>
  );
}

function KindFields({ filter, now, onChange }: KindFieldsProps): ReactNode {
  switch (filter.group) {
    case DateGroup.ALL:
    case DateGroup.ANCESTORS:
      return <FilterFields fields={[kindField(now, filter, onChange)]} />;
    case DateGroup.BIRTHDAYS:
      return null;
  }
}

function kindField(
  now: Date,
  { kinds: chosen }: DateFilter,
  onChange: (filter: DateFilter) => void,
): FilterField {
  const known = knownKinds(now);
  const kinds = kindOrder.filter((kind) => known.has(kind));
  return {
    choose: (choices) => onChange(chosenKinds(choices == null ? null : choicesIn(choices, kinds))),
    chosen: () => chosen,
    hasSearch: false,
    label: datesCopy.kindsLabel,
    name: 'date-kind',
    options: kinds.map((kind) => ({ text: kindNames[kind], value: kind })),
  };
}

type KindFieldsProps = { filter: DateFilter; now: Date; onChange: (filter: DateFilter) => void };
