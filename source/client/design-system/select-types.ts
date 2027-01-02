type MultipleChoice = {
  onChange: (values: ReadonlyArray<string> | null) => void;
  values: ReadonlyArray<string> | null;
};

export type MultipleChoiceProps = MultipleChoice & SelectNames & SelectSource;

export type MultipleSelectProps = MultipleChoiceProps & MultipleSelectTexts;

type MultipleSelectTexts = { chosenText: string; onlyText: string };

type SelectNames = { id: string; labelId: string };

export type SelectOption = { count?: number; detail?: string | null; text: string; value: string };

export type SelectProps = SelectNames & SelectSource & SingleChoice;

export type SelectSearch = {
  emptyText: string;
  isFound: (option: SelectOption, searchText: string) => boolean;
  label: string;
  placeholder: string;
};

type SelectSource = {
  options: ReadonlyArray<SelectOption>;
  search?: SelectSearch | null | undefined;
};

type SingleChoice = {
  description?: string | undefined;
  isDisabled?: boolean | undefined;
  onChange: (value: string) => void;
  value: string;
};
