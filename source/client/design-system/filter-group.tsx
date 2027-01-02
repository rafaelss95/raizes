import type { ReactNode } from 'react';
import { useId, useState } from 'react';
import '#source/client/design-system/filter-group.css';
import { activeFiltersText, controlsCopy } from '#source/client/texts/controls-texts';

export enum FilterGroupLook {
  PANEL = 'panel',
  SPREAD = 'spread',
}

enum FilterCount {
  FEW = 'few',
  LONE = 'lone',
  MANY = 'many',
}

const gridClasses = {
  [FilterCount.FEW]: 'filter-fields',
  [FilterCount.LONE]: 'lone-filter',
  [FilterCount.MANY]: 'filter-fields',
} satisfies Record<FilterCount, string>;

function FilterGroupRoot(props: FilterGroupProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const count = filterCountOf(props);
  const { activeCount } = props;
  return (
    <div className="filter-panel" data-look={props.look ?? FilterGroupLook.PANEL}>
      {hasToggle(count) ? (
        <button
          aria-expanded={isOpen}
          aria-label={activeFiltersText(activeCount)}
          className="button filter-toggle"
          onClick={() => setIsOpen(!isOpen)}
          type="button"
        >
          {controlsCopy.filters}
          {activeCount === 0 ? null : <span className="filters-badge">{activeCount}</span>}
        </button>
      ) : null}
      <div className={gridClasses[count]}>{props.children}</div>
    </div>
  );
}

function FilterGroupField(props: FilterFieldProps): ReactNode {
  const id = useId();
  const labelId = `${id}-label`;
  return (
    <div className="filter-field">
      <span className="filter-label" id={labelId}>
        {props.label}
      </span>
      {props.children({ id: `${id}-button`, labelId })}
    </div>
  );
}

function filterCountOf({ fieldCount, openFieldCount }: FilterCounts): FilterCount {
  if (fieldCount > openFieldCount) {
    return FilterCount.MANY;
  }
  return fieldCount === 1 ? FilterCount.LONE : FilterCount.FEW;
}

function hasToggle(count: FilterCount): boolean {
  switch (count) {
    case FilterCount.FEW:
    case FilterCount.LONE:
      return false;
    case FilterCount.MANY:
      return true;
  }
}

export const FilterGroup = { Field: FilterGroupField, Root: FilterGroupRoot } as const;

type FieldNames = { id: string; labelId: string };

type FilterCounts = { fieldCount: number; openFieldCount: number };

type FilterFieldProps = { children: (names: FieldNames) => ReactNode; label: string };

type FilterGroupContent = {
  activeCount: number;
  children: ReactNode;
  look?: FilterGroupLook | undefined;
};

type FilterGroupProps = FilterCounts & FilterGroupContent;
