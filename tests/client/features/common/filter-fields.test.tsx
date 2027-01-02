import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { FilterField } from '#source/client/controls/filter-panel';
import { FilterGroupLook } from '#source/client/design-system/filter-group';
import { ListFit } from '#source/client/design-system/list-fit';
import { FilterFields } from '#source/client/features/common/filter-fields';
import { controlsCopy } from '#source/client/texts/controls-texts';
import { listedOptions, openList, pressOption } from '#tests/client/support/select-presses';

const options = [
  { otherNames: ['Zé'], text: 'José', value: 'one' },
  { text: 'Rosa', value: 'two' },
];

function fieldNamed(label: string, changes: Partial<FilterField> = {}): FilterField {
  return {
    choose: vi.fn<FilterField['choose']>(),
    chosen: () => null,
    hasSearch: false,
    label,
    name: label,
    options,
    ...changes,
  };
}

function shownLabels(): ReadonlyArray<string | null> {
  return screen.getAllByText(/^Campo/u).map(({ textContent }) => textContent);
}

test('sorts the fields and leaves out one with nothing to choose', () => {
  const loneOptions = options.slice(1);
  render(
    <FilterFields
      fields={[
        fieldNamed('Campo b'),
        fieldNamed('Campo c', { options: loneOptions }),
        fieldNamed('Campo a'),
      ]}
    />,
  );
  expect(shownLabels()).toStrictEqual(['Campo a', 'Campo b']);
  expect(screen.queryByRole('button', { name: controlsCopy.filters })).toBeNull();
});

test('folds many fields behind a button that counts the filters in use', () => {
  render(
    <FilterFields
      fields={[
        fieldNamed('Campo a'),
        fieldNamed('Campo b', { chosen: () => ['one'] }),
        fieldNamed('Campo c'),
      ]}
    />,
  );
  const toggle = screen.getByRole('button', { name: /1/u });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
});

test.each([
  { fit: ListFit.WINDOW, label: 'Campo b', look: FilterGroupLook.PANEL },
  { fit: ListFit.PAGE_START, label: 'Campo a', look: FilterGroupLook.PAGE },
  { fit: ListFit.PAGE_END, label: 'Campo b', look: FilterGroupLook.PAGE },
])('fits the list of $label to the place of the filters: $look', async ({ fit, label, look }) => {
  render(<FilterFields fields={[fieldNamed('Campo a'), fieldNamed('Campo b')]} look={look} />);
  await openList(screen.getByRole('combobox', { name: new RegExp(label, 'u') }));
  expect(screen.getByRole('listbox')).toHaveAttribute('data-fit', fit);
});

test('finds an option by another name of it', async () => {
  const field = fieldNamed('Campo', { hasSearch: true });
  render(<FilterFields fields={[field]} />);
  await openList(screen.getByRole('combobox', { name: /Campo/u }));
  fireEvent.change(screen.getByRole('combobox', { name: controlsCopy.optionSearch }), {
    target: { value: 'ze' },
  });
  expect(listedOptions()).toHaveLength(1);
  pressOption(/José/u);
  expect(field.choose).toHaveBeenCalledExactlyOnceWith(['two']);
});
