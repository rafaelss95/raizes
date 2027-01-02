import type { ComboboxPopupProps } from '@base-ui/react/combobox';
import type { BaseUIEvent } from '@base-ui/react/types';
import type { KeyboardEvent, ReactNode, RefObject, UIEvent } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { use, useRef, useState } from 'react';
import type {
  MultipleSelectProps,
  SelectOption,
  SelectProps,
  SelectSearch,
} from '#source/client/design-system/select-types';
import { ListFitContext, listAlignments } from '#source/client/design-system/list-fit';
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
import { isTypedKey, keepTyped } from '#source/client/design-system/typed-key';
import { useSmallScreen } from '#source/client/design-system/use-screen';
import '#source/client/design-system/select.css';

const HALF = 0.5;
const listStarts: ListStarts = { [SelectLook.SEARCHED_SINGLE]: showChosen };
const PAGE_LENGTH = 40;
const SCREENS_AHEAD = 2;

enum PointedBy {
  KEYBOARD = 'keyboard',
  OTHER = 'other',
}

export function SearchableSelect(props: Searchable<SelectProps>): ReactNode {
  const { onChange, options, search, value } = props;
  const chosen = options.find((option) => option.value === value) ?? null;
  const isSmall = useSmallScreen();
  const trigger = useTrigger();
  const pointing = usePointing();
  const growth = useGrowth(chosenIndex(options, value));
  return (
    <Combobox.Root
      disabled={props.isDisabled === true}
      filter={search.isFound}
      isItemEqualToValue={isSameOption}
      items={options}
      itemToStringLabel={textOf}
      itemToStringValue={valueOf}
      limit={growth.length}
      onInputValueChange={growth.handleRestart}
      onItemHighlighted={pointing.handleHighlight}
      onOpenChange={trigger.handleOpenChange}
      onOpenChangeComplete={growth.handleRestart}
      onValueChange={(option) => {
        if (option != null) {
          onChange(option.value);
        }
      }}
      open={trigger.isOpen}
      value={chosen}
    >
      <SingleTrigger select={props} trigger={trigger} />
      <SearchableList
        field={trigger.field}
        initialFocus={!isSmall}
        labelId={props.labelId}
        look={SelectLook.SEARCHED_SINGLE}
        onScroll={growth.handleScroll}
        pointing={pointing.by}
        search={search}
      >
        {(option: SelectOption) => (
          <Combobox.Item className="select-option" key={option.value} value={option}>
            <SingleOptionFace option={option} />
          </Combobox.Item>
        )}
      </SearchableList>
    </Combobox.Root>
  );
}

export function SearchableMultipleSelect(props: Searchable<MultipleSelectProps>): ReactNode {
  const { options, search, values } = props;
  const trigger = useTrigger();
  const growth = useGrowth(0);
  const pointing = usePointing();
  const chosenValues = new Set(values ?? options.map(({ value }) => value));
  return (
    <Combobox.Root
      filter={search.isFound}
      isItemEqualToValue={isSameOption}
      items={options}
      itemToStringLabel={textOf}
      itemToStringValue={valueOf}
      limit={growth.length}
      multiple
      onInputValueChange={growth.handleRestart}
      onItemHighlighted={pointing.handleHighlight}
      onOpenChange={trigger.handleOpenChange}
      onOpenChangeComplete={growth.handleRestart}
      onValueChange={(next) => chooseAmong(props, next)}
      open={trigger.isOpen}
      value={options.filter(({ value }) => chosenValues.has(value))}
    >
      <MultipleTrigger select={props} trigger={trigger} />
      <SearchableList
        field={trigger.field}
        initialFocus={isKeyboard}
        labelId={props.labelId}
        look={SelectLook.SEARCHED_MULTIPLE}
        onScroll={growth.handleScroll}
        pointing={pointing.by}
        search={search}
      >
        {(option: SelectOption) => (
          <MultipleItem
            isSole={chosenValues.size === 1 && chosenValues.has(option.value)}
            key={option.value}
            onChooseOnly={() => chooseAmong(props, [option])}
            onlyText={props.onlyText}
            option={option}
          />
        )}
      </SearchableList>
    </Combobox.Root>
  );
}

function MultipleItem({ isSole, onChooseOnly, onlyText, option }: MultipleItemProps): ReactNode {
  return (
    <Combobox.Item className="multiselect-option" data-sole={isSole} value={option}>
      <MultipleOptionFace onChooseOnly={onChooseOnly} onlyText={onlyText} option={option} />
    </Combobox.Item>
  );
}

function SingleTrigger(props: SingleTriggerProps): ReactNode {
  const { description, id, labelId, options, value } = props.select;
  return (
    <Combobox.Trigger
      aria-description={description}
      aria-labelledby={labelId}
      className="select-button"
      id={id}
      onKeyDown={(event) => answerKey(event, props.trigger)}
    >
      <SelectFace>{singleText(options, value)}</SelectFace>
    </Combobox.Trigger>
  );
}

function MultipleTrigger(props: MultipleTriggerProps): ReactNode {
  return (
    <Combobox.Trigger
      aria-labelledby={props.select.labelId}
      className="multiselect-button"
      data-filtered={props.select.values != null}
      id={props.select.id}
      onKeyDown={(event) => answerKey(event, props.trigger)}
    >
      <SelectFace>{props.select.chosenText}</SelectFace>
    </Combobox.Trigger>
  );
}

function SearchableList(props: SearchableListProps): ReactNode {
  const { search } = props;
  const fit = use(ListFitContext);
  return (
    <Combobox.Portal>
      <Combobox.Positioner
        align={listAlignments[fit]}
        className="select-place"
        collisionAvoidance={popupPlacement.collisionAvoidance}
        collisionPadding={popupPlacement.collisionPadding}
        positionMethod={popupPlacement.positionMethod}
        sideOffset={popupPlacement.sideOffset}
      >
        <Combobox.Popup
          aria-labelledby={props.labelId}
          className="select-sheet"
          data-fit={fit}
          data-look={props.look}
          data-pointing={props.pointing}
          data-scroll-area=""
          initialFocus={props.initialFocus}
        >
          <Combobox.Input
            aria-label={search.label}
            className="select-query"
            placeholder={search.placeholder}
            ref={props.field}
            type="search"
          />
          <Combobox.Empty className="select-empty">{search.emptyText}</Combobox.Empty>
          <Combobox.List
            className="select-list"
            onScroll={props.onScroll}
            ref={listStarts[props.look]}
          >
            {props.children}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

function answerKey(
  event: BaseUIEvent<KeyboardEvent>,
  { field, handleOpenChange, isOpen }: TriggerState,
): void {
  keepTyped(event);
  if (!isOpen) {
    return;
  }
  if (event.key === 'Escape') {
    event.stopPropagation();
    handleOpenChange(false);
  } else if (isTypedKey(event)) {
    field.current?.focus();
  }
}

function chooseAmong(
  { onChange, options }: MultipleSelectProps,
  chosenOptions: ReadonlyArray<SelectOption>,
): void {
  onChange(
    choicesAfter(
      options,
      chosenOptions.map((option) => valueOf(option)),
    ),
  );
}

function chosenIndex(options: ReadonlyArray<SelectOption>, value: string): number {
  return Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
}

function isKeyboard(openType: string): boolean {
  return openType === 'keyboard';
}

function isSameOption(one: SelectOption, other: SelectOption): boolean {
  return one.value === other.value;
}

function showChosen(list: HTMLElement | null): void {
  const chosen = list?.querySelector<HTMLElement>('[aria-selected="true"]');
  if (list != null && chosen != null) {
    const freeHeight = list.clientHeight - chosen.offsetHeight;
    Object.assign(list, { scrollTop: Math.max(0, chosen.offsetTop - freeHeight * HALF) });
  }
}

function textOf({ text }: SelectOption): string {
  return text;
}

function valueOf({ value }: SelectOption): string {
  return value;
}

function useGrowth(shownIndex: number): Growth {
  const shortest = shownIndex + PAGE_LENGTH;
  const [length, setLength] = useState(shortest);
  return {
    handleRestart: (): void => setLength(shortest),
    handleScroll: ({ currentTarget: { clientHeight, scrollHeight, scrollTop } }): void => {
      if (scrollHeight - scrollTop - clientHeight < clientHeight * SCREENS_AHEAD) {
        setLength((current) => current + PAGE_LENGTH);
      }
    },
    length: Math.max(length, shortest),
  };
}

function usePointing(): Pointing {
  const [by, setBy] = useState(PointedBy.OTHER);
  return {
    by,
    handleHighlight: (_option, { reason }): void =>
      setBy(reason === 'keyboard' ? PointedBy.KEYBOARD : PointedBy.OTHER),
  };
}

function useTrigger(): TriggerState {
  const field = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  return { field, handleOpenChange: setIsOpen, isOpen };
}

type Growth = {
  handleRestart: () => void;
  handleScroll: (event: UIEvent<HTMLElement>) => void;
  length: number;
};

type ListStarts = Partial<Record<SelectLook, (list: HTMLElement | null) => void>>;

type MultipleGiven = { select: MultipleSelectProps };

type MultipleItemProps = {
  isSole: boolean;
  onChooseOnly: () => void;
  onlyText: string;
  option: SelectOption;
};

type MultipleTriggerProps = MultipleGiven & TriggerGiven;

type Pointing = {
  by: PointedBy;
  handleHighlight: (option: SelectOption | undefined, details: PointingDetails) => void;
};

type PointingDetails = { reason: string };

type SearchGiven = { search: SelectSearch };

type Searchable<T> = Omit<T, 'search'> & SearchGiven;

type SearchableListProps = {
  children: (option: SelectOption) => ReactNode;
  field: RefObject<HTMLInputElement | null>;
  initialFocus: ComboboxPopupProps['initialFocus'];
  labelId: string;
  look: SelectLook;
  onScroll: (event: UIEvent<HTMLElement>) => void;
  pointing: PointedBy;
  search: SelectSearch;
};

type SingleGiven = { select: SelectProps };

type SingleTriggerProps = SingleGiven & TriggerGiven;

type TriggerGiven = { trigger: TriggerState };

type TriggerState = {
  field: RefObject<HTMLInputElement | null>;
  handleOpenChange: (isOpen: boolean) => void;
  isOpen: boolean;
};
