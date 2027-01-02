import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import { storeStartPerson } from '#source/client/app/start-person';
import { viewState } from '#source/client/app/view-state';
import { Select } from '#source/client/design-system/select';
import { setFamily } from '#source/client/family/family-store';
import { personOptions, personSearch } from '#source/client/features/common/person-choices';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { showScreenSize } from '#tests/client/support/screen-size';
import { listedOptions, openList } from '#tests/client/support/select-presses';
import { familyWithPerson } from '#tests/support/scene-family';

const LABEL = 'Person';
const LIST_TOP_IN_PIXELS = 900;

async function openPeople(): Promise<HTMLElement> {
  const options = personOptions([
    { text: 'Gil Lago Filho', value: 'grandfather' },
    { text: 'Helena Serra Lago', value: 'grandmother' },
    { text: 'Another family', value: 'nobody' },
  ]);
  render(
    <>
      <span id="label">{LABEL}</span>
      <Select
        id="person"
        labelId="label"
        onChange={vi.fn<(value: string) => void>()}
        options={options}
        search={personSearch}
        value="grandmother"
      />
    </>,
  );
  await openList(screen.getByRole('combobox', { name: new RegExp(LABEL, 'u') }));
  return screen.getByPlaceholderText(controlsCopy.personSearch);
}

beforeEach(() => {
  showScreenSize();
  setFamily(familyWithPerson('grandfather', { searchNames: ['Gilberto do Lago'] }));
  storeStartPerson('father');
  viewState.rootId = 'father';
});

test('tells what each person of the list is to the reader', async () => {
  await openPeople();
  expect(listedOptions().map(({ textContent }) => textContent)).toStrictEqual([
    expect.stringMatching(/^Gil Lago FilhoPai/u),
    expect.stringMatching(/^Helena Serra LagoM.e/u),
    expect.stringMatching(/^Another family/u),
  ]);
});

test.each([
  { name: 'Gil Lago Filho', text: 'gilberto' },
  { name: 'Helena Serra Lago', text: 'mae' },
  { name: 'Another family', text: 'another' },
])('finds "$text" in the list', async ({ name, text }) => {
  const search = await openPeople();
  fireEvent.change(search, { target: { value: text } });
  expect(listedOptions().map(({ textContent }) => textContent.startsWith(name))).toStrictEqual([
    true,
  ]);
});

test('tells when nobody is found', async () => {
  const search = await openPeople();
  fireEvent.change(search, { target: { value: 'zzz' } });
  expect(screen.getByText(controlsCopy.nobodyFound)).toBeVisible();
});

test('opens the list at the chosen person', async () => {
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(LIST_TOP_IN_PIXELS);
  await openPeople();
  expect(screen.getByRole('listbox').scrollTop).toBe(LIST_TOP_IN_PIXELS);
});
