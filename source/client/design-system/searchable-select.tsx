import type { ComboboxPopupProps } from '@base-ui/react/combobox';
import type { ReactNode, UIEvent } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { useState } from 'react';
import type {
  MultipleSelectProps,
  SelectOption,
  SelectProps,
  SelectSearch,
} from '#source/client/design-system/select-types';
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
import '#source/client/design-system/select.css';

const initialFocuses: InitialFocuses = { [SelectLook.SEARCHED_MULTIPLE]: isKeyboard };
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
  const pointing = usePointing();
  const growth = useGrowth(
    Math.max(
      0,
      options.findIndex((option) => option.value === value),
    ),
  );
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
      onOpenChange={growth.handleRestart}
      onValueChange={(option) => {
        if (option != null) {
          onChange(option.value);
        }
      }}
      value={chosen}
    >
      <SingleTrigger select={props} />
      <SearchableList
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
  const [isOpen, setIsOpen] = useState(false);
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
      onOpenChange={setIsOpen}
      onOpenChangeComplete={growth.handleRestart}
      onValueChange={(next) => chooseAmong(props, next)}
      open={isOpen}
      value={options.filter(({ value }) => chosenValues.has(value))}
    >
      <MultipleTrigger isOpen={isOpen} onClose={() => setIsOpen(false)} select={props} />
      <SearchableList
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

function SingleTrigger({ select }: SingleTriggerProps): ReactNode {
  return (
    <Combobox.Trigger
      aria-description={select.description}
      aria-labelledby={select.labelId}
      className="select-button"
      id={select.id}
    >
      <SelectFace>{singleText(select.options, select.value)}</SelectFace>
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
      onKeyDown={(event) => {
        if (event.key === 'Escape' && props.isOpen) {
          event.stopPropagation();
          props.onClose();
        }
      }}
    >
      <SelectFace>{props.select.chosenText}</SelectFace>
    </Combobox.Trigger>
  );
}

function SearchableList(props: SearchableListProps): ReactNode {
  const { search } = props;
  return (
    <Combobox.Portal>
      <Combobox.Positioner
        align={popupPlacement.align}
        className="select-place"
        collisionAvoidance={popupPlacement.collisionAvoidance}
        collisionPadding={popupPlacement.collisionPadding}
        positionMethod={popupPlacement.positionMethod}
        sideOffset={popupPlacement.sideOffset}
      >
        <Combobox.Popup
          aria-labelledby={props.labelId}
          className="select-sheet"
          data-look={props.look}
          data-pointing={props.pointing}
          data-scroll-area=""
          initialFocus={initialFocuses[props.look]}
        >
          <Combobox.Input
            aria-label={search.label}
            className="select-query"
            placeholder={search.placeholder}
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

type Growth = {
  handleRestart: () => void;
  handleScroll: (event: UIEvent<HTMLElement>) => void;
  length: number;
};

type InitialFocuses = Partial<Record<SelectLook, ComboboxPopupProps['initialFocus']>>;

type ListStarts = Partial<Record<SelectLook, (list: HTMLElement | null) => void>>;

type MultipleItemProps = {
  isSole: boolean;
  onChooseOnly: () => void;
  onlyText: string;
  option: SelectOption;
};

type MultipleTriggerProps = { isOpen: boolean; onClose: () => void; select: MultipleSelectProps };

type Pointing = {
  by: PointedBy;
  handleHighlight: (option: SelectOption | undefined, details: PointingDetails) => void;
};

type PointingDetails = { reason: string };

type SearchGiven = { search: SelectSearch };

type Searchable<T> = Omit<T, 'search'> & SearchGiven;

type SearchableListProps = {
  children: (option: SelectOption) => ReactNode;
  labelId: string;
  look: SelectLook;
  onScroll: (event: UIEvent<HTMLElement>) => void;
  pointing: PointedBy;
  search: SelectSearch;
};

type SingleTriggerProps = { select: SelectProps };
