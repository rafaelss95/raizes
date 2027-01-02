import type { ReactNode } from 'react';
import type { SelectOption } from '#source/client/design-system/select-types';
import { SidePressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function SelectFace(props: SelectFaceProps): ReactNode {
  return (
    <>
      <span className="select-text">{props.children}</span>
      <span aria-hidden="true" className="select-chevron" />
    </>
  );
}

export function SingleOptionFace(props: SingleOptionFaceProps): ReactNode {
  const { detail, text } = props.option;
  return (
    <>
      <span>
        {text}
        {detail == null ? null : (
          <Words className="person-option-role" tag={WordsTag.NOTE}>
            {detail}
          </Words>
        )}
      </span>
      <OptionCheck />
    </>
  );
}

export function MultipleOptionFace(props: MultipleOptionFaceProps): ReactNode {
  const { count, text, value } = props.option;
  return (
    <>
      <span className="option-text">
        {text}
        {count == null ? null : (
          <Words className="option-count" tag={WordsTag.NOTE}>
            {' '}
            {count}
          </Words>
        )}
      </span>
      <SidePressable className="multiselect-only" onPress={() => props.onChooseOnly([value])}>
        {props.onlyText}
      </SidePressable>
      <OptionCheck />
    </>
  );
}

function OptionCheck(): ReactNode {
  return (
    <span aria-hidden="true" className="multiselect-check">
      ✓
    </span>
  );
}

type MultipleOptionFaceProps = {
  onChooseOnly: (values: ReadonlyArray<string>) => void;
  onlyText: string;
  option: SelectOption;
};

type SelectFaceProps = { children: ReactNode };

type SingleOptionFaceProps = { option: SelectOption };
