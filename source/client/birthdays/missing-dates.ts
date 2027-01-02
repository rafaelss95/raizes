import { readToldDates } from '#source/client/birthdays/told-dates';
import { peopleWithoutBirthday } from '#source/client/birthdays/upcoming-birthdays';
import { nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { birthdaysCopy, toldDateText } from '#source/client/texts/birthdays-texts';

const PAGE_LANGUAGE = 'pt-BR';

export function missingDateIds(): ReadonlyArray<string> {
  return peopleWithoutBirthday()
    .map(({ id }) => id)
    .toSorted((one, other) =>
      nameWithSurname(one).localeCompare(nameWithSurname(other), PAGE_LANGUAGE),
    );
}

export function missingDateOf(id: string): MissingDate {
  const toldDate = readToldDates().get(id);
  const name = nameWithSurname(id);
  return toldDate == null
    ? { action: birthdaysCopy.add, day: birthdaysCopy.unknownDay, name, note: roleInList(id) }
    : {
        action: birthdaysCopy.correct,
        day: String(toldDate.day),
        name,
        note: toldDateText(toldDate),
      };
}

type MissingDate = { action: string; day: string; name: string; note: string };
