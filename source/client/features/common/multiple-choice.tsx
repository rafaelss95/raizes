import type { ReactNode } from 'react';
import type { MultipleChoiceProps } from '#source/client/design-system/select-types';
import { MultipleSelect } from '#source/client/design-system/select';
import { chosenText, controlsCopy } from '#source/client/texts/controls-texts';

export function MultipleChoice(props: MultipleChoiceProps): ReactNode {
  return (
    <MultipleSelect
      chosenText={chosenText(props.options, props.values)}
      id={props.id}
      labelId={props.labelId}
      onChange={props.onChange}
      onlyText={controlsCopy.onlyThis}
      options={props.options}
      search={props.search}
      values={props.values}
    />
  );
}
