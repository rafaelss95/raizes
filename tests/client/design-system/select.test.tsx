import type { RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type {
  MultipleSelectProps,
  SelectOption,
  SelectProps,
  SelectSearch,
} from '#source/client/design-system/select-types';
import { MultipleSelect, Select } from '#source/client/design-system/select';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { shownAfterEscapes } from '#tests/client/support/escape-in-window';
import { showScreenSize } from '#tests/client/support/screen-size';
import { listedOptions, openList, pressOption } from '#tests/client/support/select-presses';

const CHOSEN_INDEX = 80;
const CHOSEN_TEXT = 'Uma escolha';
const LONG_LIST_LENGTH = 90;
const PAGE_LENGTH = 40;
const ROWS_ABOVE_CHOSEN = 20;
const names = { id: 'places-button', labelId: 'places-label' };
const options = [
  { count: 3, text: 'Lago', value: 'lake' },
  { detail: 'avó', text: 'Serra', value: 'hill' },
  { text: 'Bosque', value: 'wood' },
];
const search = {
  emptyText: 'Nada aqui',
  isFound: ({ text }: SelectOption, searchText: string): boolean =>
    text.toLowerCase().includes(searchText.toLowerCase()),
  label: 'Procurar',
  placeholder: 'Procurar',
};
const longOptions = Array.from({ length: LONG_LIST_LENGTH }, (_empty, index) => ({
  text: `Lugar ${String(index)}`,
  value: String(index),
}));
const searches = [
  { given: { search: null }, name: 'without a search' },
  { given: { search }, name: 'with a search' },
] as const;

beforeEach(() => showScreenSize());

function manySelect(
  given: SelectSearch | null,
  values: ReadonlyArray<string> | null,
  choose = vi.fn<MultipleSelectProps['onChange']>(),
): ReactElement {
  return (
    <MultipleSelect
      chosenText={CHOSEN_TEXT}
      id={names.id}
      labelId={names.labelId}
      onChange={choose}
      onlyText={controlsCopy.onlyThis}
      options={options}
      search={given}
      values={values}
    />
  );
}

function oneSelect(given: SelectSearch | null, choose: SelectProps['onChange']): ReactElement {
  return (
    <Select
      id={names.id}
      labelId={names.labelId}
      onChange={choose}
      options={options}
      search={given}
      value="hill"
    />
  );
}

async function openedByMouse(): Promise<HTMLElement> {
  const trigger = screen.getByRole('combobox');
  trigger.focus();
  fireEvent.pointerDown(trigger, { pointerType: 'mouse' });
  await openList(trigger);
  await vi.waitFor(() =>
    expect(screen.getByRole('dialog')).not.toHaveAttribute('data-starting-style'),
  );
  return trigger;
}

async function openedMultiple(
  given: GivenSearch,
  values: ReadonlyArray<string> | null,
): Promise<ChooseMany> {
  const choose = vi.fn<MultipleSelectProps['onChange']>();
  render(manySelect(given.search, values, choose));
  await openList(screen.getByRole('combobox'));
  return choose;
}

function renderLong(value: string): RenderResult {
  return render(
    <Select
      id={names.id}
      labelId={names.labelId}
      onChange={vi.fn<SelectProps['onChange']>()}
      options={longOptions}
      search={search}
      value={value}
    />,
  );
}

test.each(searches)('chooses one option $name', async ({ given }) => {
  const choose = vi.fn<SelectProps['onChange']>();
  render(
    <>
      <span id={names.labelId}>{search.label}</span>
      <Select
        id={names.id}
        labelId={names.labelId}
        onChange={choose}
        options={options}
        search={given.search}
        value="hill"
      />
    </>,
  );
  const trigger = screen.getByRole('combobox', { name: search.label });
  expect(trigger).toHaveTextContent('Serra');
  await openList(trigger);
  expect(screen.getByRole('option', { name: /Serra/u })).toHaveAttribute('aria-selected', 'true');
  pressOption(/Bosque/u);
  expect(choose).toHaveBeenCalledExactlyOnceWith('wood');
});

test.each(searches)('leaves one option out $name', async ({ given }) => {
  const choose = await openedMultiple(given, null);
  pressOption(/Serra/u);
  expect(choose).toHaveBeenCalledExactlyOnceWith(['lake', 'wood']);
});

test.each(searches)('keeps a single option $name', async ({ given }) => {
  const choose = await openedMultiple(given, null);
  const option = screen.getByRole('option', { name: /Lago/u });
  fireEvent.click(within(option).getByText(controlsCopy.onlyThis));
  expect(choose).toHaveBeenCalledExactlyOnceWith(['lake']);
});

test.each(searches)('goes back to everything when the last one leaves $name', async ({ given }) => {
  const choose = await openedMultiple(given, ['hill']);
  expect(screen.getAllByRole('combobox').at(0)).toHaveTextContent(CHOSEN_TEXT);
  pressOption(/Serra/u);
  expect(choose).toHaveBeenCalledExactlyOnceWith(null);
});

test('finds an option by what is typed and says when there is none', async () => {
  render(
    <Select
      id={names.id}
      labelId={names.labelId}
      onChange={vi.fn<SelectProps['onChange']>()}
      options={options}
      search={search}
      value="hill"
    />,
  );
  await openList(screen.getByRole('combobox'));
  const field = screen.getByRole('combobox', { name: search.label });
  fireEvent.change(field, { target: { value: 'bos' } });
  expect(listedOptions()).toHaveLength(1);
  fireEvent.change(field, { target: { value: 'xyz' } });
  expect(screen.getByText(search.emptyText)).toBeVisible();
});

test('draws a long list little by little, from just above the chosen one', async () => {
  const { unmount } = renderLong('0');
  await openList(screen.getByRole('combobox'));
  expect(listedOptions()).toHaveLength(PAGE_LENGTH);
  fireEvent.scroll(screen.getByRole('listbox'));
  expect(listedOptions()).toHaveLength(PAGE_LENGTH);
  unmount();
  renderLong(String(CHOSEN_INDEX));
  await openList(screen.getByRole('combobox'));
  expect(listedOptions()).toHaveLength(LONG_LIST_LENGTH - CHOSEN_INDEX + ROWS_ABOVE_CHOSEN);
  const list = screen.getByRole('listbox');
  Object.defineProperty(list, 'clientHeight', { value: 300 });
  fireEvent.scroll(list);
  expect(listedOptions().length).toBeGreaterThanOrEqual(
    LONG_LIST_LENGTH - CHOSEN_INDEX + ROWS_ABOVE_CHOSEN + PAGE_LENGTH,
  );
  fireEvent.scroll(list);
  expect(listedOptions()).toHaveLength(LONG_LIST_LENGTH);
});

test('finds who comes before the chosen one in a long list', async () => {
  renderLong(String(CHOSEN_INDEX));
  await openList(screen.getByRole('combobox'));
  const field = screen.getByRole('combobox', { name: search.label });
  fireEvent.change(field, { target: { value: 'lugar 3' } });
  expect(screen.getByRole('option', { name: /^Lugar 3\b/u })).toBeVisible();
});

test('does not open while it is off', () => {
  render(
    <Select
      id={names.id}
      isDisabled
      labelId={names.labelId}
      onChange={vi.fn<SelectProps['onChange']>()}
      options={options}
      value="hill"
    />,
  );
  expect(screen.getByRole('combobox')).toBeDisabled();
});

test.each(searches)(
  'closes with Escape before the window that holds it $name',
  async ({ given }) => {
    const shown = await shownAfterEscapes(manySelect(given.search, null), 'combobox');
    expect(shown).toStrictEqual({ first: true, second: false });
  },
);

test('keeps the focus on the button of many options, so the phone shows no keyboard', async () => {
  render(manySelect(search, null));
  const trigger = await openedByMouse();
  expect(trigger).toHaveFocus();
});

test.each(searches)(
  'keeps the chosen option when someone types on the button $name',
  ({ given }) => {
    const choose = vi.fn<SelectProps['onChange']>();
    render(oneSelect(given.search, choose));
    const trigger = screen.getByRole('combobox');
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'l' });
    expect(choose).not.toHaveBeenCalled();
  },
);

test('sends what is typed on the button of an open list to its search', async () => {
  const choose = vi.fn<SelectProps['onChange']>();
  render(oneSelect(search, choose));
  const trigger = screen.getByRole('combobox');
  await openList(trigger);
  trigger.focus();
  fireEvent.keyDown(trigger, { key: 'l' });
  expect(screen.getByRole('combobox', { name: search.label })).toHaveFocus();
  expect(choose).not.toHaveBeenCalled();
});

test.each([
  { isSmallScreen: false, name: 'goes to the search of an open list on a computer' },
  { isSmallScreen: true, name: 'leaves the search of an open list alone on a phone' },
])('$name', async ({ isSmallScreen }) => {
  showScreenSize(isSmallScreen);
  render(oneSelect(search, vi.fn<SelectProps['onChange']>()));
  const trigger = await openedByMouse();
  await vi.waitFor(() => expect(document.activeElement === trigger).toBe(isSmallScreen));
});

type ChooseMany = ReturnType<typeof vi.fn<MultipleSelectProps['onChange']>>;

type GivenSearch = { search: SelectSearch | null };
