import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';

export function ChoiceButtons<T extends string>(props: ChoiceButtonsProps<T>): ReactNode {
  return (
    <fieldset aria-label={props.label} className={props.groupClass} data-part={props.part}>
      {props.choices.map(({ content, value }) => (
        <Pressable
          className={props.choiceClass}
          isPressed={value === props.chosen}
          key={value}
          onPress={() => props.onChoose(value)}
        >
          {content}
        </Pressable>
      ))}
    </fieldset>
  );
}

type Choice<T> = { content: ReactNode; value: T };

type ChoiceButtonsProps<T> = {
  choiceClass: string;
  choices: ReadonlyArray<Choice<T>>;
  chosen: T;
  groupClass: string;
  label: string;
  onChoose: (value: T) => void;
  part?: string | undefined;
};
