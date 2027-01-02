import type { ReactNode } from 'react';
import { Select as BaseSelect } from '@base-ui/react/select';
import { use } from 'react';
import type { MultipleSelectProps, SelectProps } from '#source/client/design-system/select-types';
import { ListFitContext, listAlignments } from '#source/client/design-system/list-fit';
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
  popupPlacement,
  SelectLook,
  singleText,
} from '#source/client/design-system/select-values';
import { keepTyped } from '#source/client/design-system/typed-key';
import '#source/client/design-system/select.css';

export function Select(props: SelectProps): ReactNode {
  const { onChange, options, search, value } = props;
  if (search != null) {
    return (
      <SearchableSelect
        description={props.description}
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
      <BaseSelect.Trigger
        aria-description={props.description}
        aria-labelledby={props.labelId}
        className="select-button"
        id={props.id}
        onKeyDown={keepTyped}
      >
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
  return search == null ? (
    <PlainMultipleSelect select={props} />
  ) : (
    <SearchableMultipleSelect
      chosenText={props.chosenText}
      id={props.id}
      labelId={props.labelId}
      onChange={onChange}
      onlyText={props.onlyText}
      options={options}
      search={search}
      values={values}
    />
  );
}

function PlainMultipleSelect({ select: props }: PlainMultipleSelectProps): ReactNode {
  const { onChange, options, values } = props;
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
        <SelectFace>{props.chosenText}</SelectFace>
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
              onlyText={props.onlyText}
              option={option}
            />
          </BaseSelect.Item>
        ))}
      </SelectList>
    </BaseSelect.Root>
  );
}

function SelectList(props: SelectListProps): ReactNode {
  const fit = use(ListFitContext);
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        align={listAlignments[fit]}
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
          data-fit={fit}
          data-look={props.look}
          data-scroll-area=""
        >
          {props.children}
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  );
}

type PlainMultipleSelectProps = { select: MultipleSelectProps };

type SelectListProps = { children: ReactNode; labelId: string; look: SelectLook };
