import type { ReactNode } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import { useStoreValue } from '#source/client/app/use-store';
import { dateStore, toggleDateForm } from '#source/client/birthdays/date-store';
import { missingDateIds, missingDateOf } from '#source/client/birthdays/missing-dates';
import { AddingRow } from '#source/client/design-system/adding-row';
import { MonthSection } from '#source/client/design-system/date-sections';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { DateForm } from '#source/client/features/family-dates/date-form';
import { birthdaysCopy } from '#source/client/texts/birthdays-texts';

const SECTION_KEY = 'without-date';

export function missingDatesSection(order: number): GrowingSection {
  return {
    frame: (rows) => (
      <MonthSection
        hint={birthdaysCopy.withoutDateHint}
        order={order}
        title={birthdaysCopy.withoutDate}
      >
        {rows}
      </MonthSection>
    ),
    key: SECTION_KEY,
    rows: missingDateIds().map(
      (id, index) => (): ReactNode => missingDateRow(id, order + index + 1),
    ),
  };
}

function missingDateRow(id: string, order: number): ReactNode {
  return <MissingDateRow id={id} key={id} order={order} />;
}

function MissingDateRow({ id, order }: MissingDateRowProps): ReactNode {
  const isOpen = useStoreValue(dateStore, ({ openId }) => openId === id);
  const savedCount = useStoreValue(dateStore, ({ savedCounts }) => savedCounts.get(id) ?? 0);
  const { action, day, name, note } = missingDateOf(id);
  return (
    <AddingRow
      action={action}
      changeCount={savedCount}
      day={day}
      isOpen={isOpen}
      name={name}
      note={note}
      onToggle={() => toggleDateForm(id)}
      order={order}
      portrait={<FamilyMonogram personId={id} />}
    >
      <DateForm id={id} name={name} />
    </AddingRow>
  );
}

type MissingDateRowProps = { id: string; order: number };
