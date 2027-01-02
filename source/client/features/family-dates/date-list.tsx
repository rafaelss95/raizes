import type { ReactNode } from 'react';
import { useEffect, useMemo } from 'react';
import type { UpcomingBirthday } from '#source/client/birthdays/upcoming-birthdays';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { DateMonth, DateRow } from '#source/client/family-dates/date-rows';
import type { DateFilter } from '#source/client/family-dates/family-dates';
import type { MemoryCard } from '#source/client/family-dates/shown-dates';
import { closeDateForm } from '#source/client/birthdays/date-store';
import { AvatarSize } from '#source/client/design-system/avatar';
import {
  CardFace,
  PortraitCount,
  PortraitFace,
  RowDay,
  RowFace,
  RowTimes,
} from '#source/client/design-system/date-faces';
import { DateItem, DateItemLook, DateRing } from '#source/client/design-system/date-item';
import {
  DateList,
  DayCards,
  DayPortraits,
  MonthSection,
} from '#source/client/design-system/date-sections';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { GrowingList } from '#source/client/design-system/growing-list';
import { Section, SectionLook } from '#source/client/design-system/section';
import { birthdaySentence } from '#source/client/family-dates/date-sentences';
import { birthdayKey, DateTrust } from '#source/client/family-dates/family-dates';
import { shownDates } from '#source/client/family-dates/shown-dates';
import { firstName } from '#source/client/family/names';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { DateDetails } from '#source/client/features/family-dates/date-details';
import { missingDatesSection } from '#source/client/features/family-dates/missing-dates';
import { todayTitleText } from '#source/client/texts/birthdays-texts';
import { absenceText, datesCopy, trustText } from '#source/client/texts/dates-texts';

const TODAY_KEY = 'today';
const dateRings = {
  [DateTrust.PROBABLE]: DateRing.DASHED,
  [DateTrust.PROVEN]: DateRing.SOLID,
  [DateTrust.TOLD]: DateRing.SOLID,
} satisfies Record<DateTrust, DateRing>;

export function FamilyDateList({ filter, now }: FamilyDateListProps): ReactNode {
  const sections = useMemo(() => dateSections(now, filter), [filter, now]);
  useEffect(() => closeDateForm, []);
  return (
    <DateList>
      <GrowingList sections={sections} />
    </DateList>
  );
}

function dateSections(now: Date, filter: DateFilter): ReadonlyArray<GrowingSection> {
  const { birthdays, hasMissingDates, isQuiet, memories, months, next } = shownDates(now, filter);
  let order = isQuiet ? Number(next != null) : birthdays.length + memories.length;
  const monthSections = months.map((month) => {
    const section = monthSection(month, order);
    order += month.rows.length + 1;
    return section;
  });
  return [
    todaySection(
      now,
      isQuiet ? SectionLook.TODAY_QUIET : SectionLook.TODAY,
      isQuiet ? (
        <QuietDay filter={filter} key={TODAY_KEY} next={next} />
      ) : (
        <DatesOfDay birthdays={birthdays} key={TODAY_KEY} memories={memories} />
      ),
    ),
    monthSections,
    hasMissingDates ? [missingDatesSection(order)] : [],
  ].flat();
}

function monthSection({ rows, title }: DateMonth, order: number): GrowingSection {
  return {
    frame: (shownRows) => (
      <MonthSection order={order} title={title}>
        {shownRows}
      </MonthSection>
    ),
    key: title,
    rows: rows.map((row, index) => (): ReactNode => dateLine(row, order + index + 1)),
  };
}

function dateLine(row: DateRow, order: number): ReactNode {
  return <DateLine key={row.key} order={order} row={row} />;
}

function todaySection(now: Date, look: SectionLook, content: ReactNode): GrowingSection {
  return {
    frame: (rows) => (
      <Section look={look} title={todayTitleText(now.getDate(), now.getMonth() + 1)}>
        {rows}
      </Section>
    ),
    key: TODAY_KEY,
    rows: [(): ReactNode => content],
  };
}

function DateLine({ order, row }: DateLineProps): ReactNode {
  const { date, key, name, note, people, timeTexts, trust } = row;
  const [personId = '', partnerId] = people;
  return (
    <DateItem
      details={<DateDetails dateKey={key} />}
      look={DateItemLook.ROW}
      menuTarget={personId}
      order={order}
      ring={dateRings[trust]}
    >
      <RowFace
        caution={trustText(trust)}
        day={<RowDay>{date.getDate()}</RowDay>}
        name={name}
        note={note}
        portrait={
          <FamilyMonogram
            letters={partnerId == null ? undefined : coupleLetters(people)}
            personId={personId}
          />
        }
        portraitCount={partnerId == null ? PortraitCount.ONE : PortraitCount.COUPLE}
      >
        <RowTimes texts={timeTexts} />
      </RowFace>
    </DateItem>
  );
}

function DatesOfDay({ birthdays, memories }: DatesOfDayProps): ReactNode {
  return (
    <>
      {birthdays.length === 0 ? null : (
        <DayPortraits>
          {birthdays.map((birthday, index) => (
            <Portrait birthday={birthday} key={birthday.person.id} order={index} />
          ))}
        </DayPortraits>
      )}
      <DayCards>
        {memories.map((memory, index) => (
          <Card card={memory} key={memory.key} order={birthdays.length + index} />
        ))}
      </DayCards>
    </>
  );
}

function Card({ card, order }: CardProps): ReactNode {
  return (
    <DateItem
      details={<DateDetails dateKey={card.key} />}
      look={DateItemLook.CARD}
      menuTarget={card.personId}
      order={order}
    >
      <CardFace
        caution={trustText(card.trust)}
        detail={card.detail}
        lead={card.lead}
        title={card.title}
      />
    </DateItem>
  );
}

function Portrait({ birthday, order }: PortraitProps): ReactNode {
  const { id, name } = birthday.person;
  return (
    <DateItem
      details={<DateDetails dateKey={birthdayKey(birthday)} />}
      look={DateItemLook.PORTRAIT}
      menuTarget={id}
      order={order}
    >
      <PortraitFace
        note={name}
        portrait={<FamilyMonogram personId={id} size={AvatarSize.LARGE} />}
        title={birthdaySentence(birthday)}
      />
    </DateItem>
  );
}

function QuietDay({ filter: { group, kinds }, next }: QuietDayProps): ReactNode {
  return (
    <>
      <EmptyState
        hint={next == null ? datesCopy.noneRecorded : datesCopy.nextOne}
        picture={EmptyPicture.CALENDAR}
        title={absenceText(group, kinds)}
      />
      {next == null ? null : (
        <DayCards>
          <Card card={next} order={0} />
        </DayCards>
      )}
    </>
  );
}

function coupleLetters(people: ReadonlyArray<string>): string {
  return people.map((id) => firstName(id).charAt(0)).join(' ');
}

type CardProps = { card: MemoryCard; order: number };

type DateLineProps = { order: number; row: DateRow };

type DatesOfDayProps = {
  birthdays: ReadonlyArray<UpcomingBirthday>;
  memories: ReadonlyArray<MemoryCard>;
};

type FamilyDateListProps = { filter: DateFilter; now: Date };

type PortraitProps = { birthday: UpcomingBirthday; order: number };

type QuietDayProps = { filter: DateFilter; next: MemoryCard | null };
