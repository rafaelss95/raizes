import type { ReactNode } from 'react';
import { Select as BaseSelect } from '@base-ui/react/select';
import type { MultipleSelectProps, SelectProps } from '#source/client/design-system/select-types';
import {
  SearchableMultipleSelect,
  SearchableSelect,
} from '#source/client/design-system/searchable-select';
import {
  MultipleOptionFace,
  SelectFace,
  SingleOptionFace,
} from '#source/client/design-system/select-parts';
import {
  choicesAfter,
  multipleText,
  popupPlacement,
  SelectLook,
  singleText,
} from '#source/client/design-system/select-values';
import '#source/client/design-system/select.css';

export function Select(props: SelectProps): ReactNode {
  const { onChange, options, search, value } = props;
  if (search != null) {
    return (
      <SearchableSelect
        id={props.id}
        isDisabled={props.isDisabled}
        labelId={props.labelId}
        onChange={onChange}
        options={options}
        search={search}
        value={value}
      />
    );
  }
  return (
    <BaseSelect.Root
      disabled={props.isDisabled === true}
      modal={false}
      onValueChange={(chosen) => {
        if (chosen != null) {
          onChange(chosen);
        }
      }}
      value={value}
    >
      <BaseSelect.Trigger aria-labelledby={props.labelId} className="select-button" id={props.id}>
        <SelectFace>{singleText(options, value)}</SelectFace>
      </BaseSelect.Trigger>
      <SelectList labelId={props.labelId} look={SelectLook.SINGLE}>
        {options.map((option) => (
          <BaseSelect.Item className="select-option" key={option.value} value={option.value}>
            <SingleOptionFace option={option} />
          </BaseSelect.Item>
        ))}
      </SelectList>
    </BaseSelect.Root>
  );
}

export function MultipleSelect(props: MultipleSelectProps): ReactNode {
  const { onChange, options, search, values } = props;
  if (search != null) {
    return (
      <SearchableMultipleSelect
        id={props.id}
        labelId={props.labelId}
        onChange={onChange}
        options={options}
        search={search}
        values={values}
      />
    );
  }
  const chosen = values ?? options.map(({ value }) => value);
  return (
    <BaseSelect.Root
      modal={false}
      multiple
      onValueChange={(next) => onChange(choicesAfter(options, next))}
      value={[...chosen]}
    >
      <BaseSelect.Trigger
        aria-labelledby={props.labelId}
        className="multiselect-button"
        data-filtered={values != null}
        id={props.id}
      >
        <SelectFace>{multipleText(options, values)}</SelectFace>
      </BaseSelect.Trigger>
      <SelectList labelId={props.labelId} look={SelectLook.MULTIPLE}>
        {options.map((option) => (
          <BaseSelect.Item
            className="multiselect-option"
            data-sole={chosen.length === 1 && chosen.includes(option.value)}
            key={option.value}
            value={option.value}
          >
            <MultipleOptionFace
              onChooseOnly={(chosenValues) => onChange(choicesAfter(options, chosenValues))}
              option={option}
            />
          </BaseSelect.Item>
        ))}
      </SelectList>
    </BaseSelect.Root>
  );
}

function SelectList(props: SelectListProps): ReactNode {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        align={popupPlacement.align}
        alignItemWithTrigger={false}
        className="select-place"
        collisionAvoidance={popupPlacement.collisionAvoidance}
        collisionPadding={popupPlacement.collisionPadding}
        positionMethod={popupPlacement.positionMethod}
        sideOffset={popupPlacement.sideOffset}
      >
        <BaseSelect.Popup
          aria-labelledby={props.labelId}
          className="select-sheet"
          data-look={props.look}
          data-scroll-area=""
        >
          {props.children}
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

type SelectListProps = { children: ReactNode; labelId: string; look: SelectLook };
