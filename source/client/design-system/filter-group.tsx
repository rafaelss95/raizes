import type { ReactNode } from 'react';
import { useId, useState } from 'react';
import type { ListFit } from '#source/client/design-system/list-fit';
import { Pressable } from '#source/client/design-system/button';
import { ListFitContext } from '#source/client/design-system/list-fit';
import '#source/client/design-system/filter-group.css';

export enum FilterGroupLook {
  PAGE = 'page',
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
        <Pressable
          className="button filter-toggle"
          isExpanded={isOpen}
          label={props.toggleName}
          onPress={() => setIsOpen(!isOpen)}
        >
          {props.toggleText}
          {activeCount === 0 ? null : <span className="filters-badge">{activeCount}</span>}
        </Pressable>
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
      <ListFitContext value={props.listFit}>
        {props.children({ id: `${id}-button`, labelId })}
      </ListFitContext>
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

type FilterFieldProps = {
  children: (names: FieldNames) => ReactNode;
  label: string;
  listFit: ListFit;
};

type FilterGroupContent = {
  activeCount: number;
  children: ReactNode;
  look?: FilterGroupLook | undefined;
  toggleName: string;
  toggleText: string;
};

type FilterGroupProps = FilterCounts & FilterGroupContent;
