import type { ReactNode } from 'react';
import { useId } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';
import '#source/client/design-system/picture-choice.css';

export enum LetterSize {
  LARGE = 'large',
  LARGEST = 'largest',
  NORMAL = 'normal',
}

export const PictureChoice = { Letter, Root, Setting } as const;

function Letter(props: LetterProps): ReactNode {
  return (
    <span className="picture-letter" data-size={props.size}>
      {props.children}
    </span>
  );
}

function Root(props: RootProps): ReactNode {
  return <div className="picture-choices">{props.children}</div>;
}

function Setting<T extends string>(props: SettingProps<T>): ReactNode {
  const titleId = useId();
  return (
    <fieldset aria-labelledby={titleId} className="picture-choice">
      <Words className="picture-choice-title" id={titleId} tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
      <div className="picture-choice-options">
        {props.options.map(({ label, picture, value }) => (
          <Pressable
            className="picture-choice-option"
            isPressed={value === props.chosen}
            key={value}
            onPress={() => props.onChoose(value)}
          >
            <span aria-hidden="true" className="picture-choice-drawing">
              {picture}
            </span>
            <span>{label}</span>
          </Pressable>
        ))}
      </div>
    </fieldset>
  );
}

type LetterProps = { children: string; size: LetterSize };

type PictureOption<T extends string> = { label: string; picture: ReactNode; value: T };

type RootProps = { children: ReactNode };

type SettingProps<T extends string> = {
  chosen: T;
  onChoose: (value: T) => void;
  options: ReadonlyArray<PictureOption<T>>;
  title: string;
};
