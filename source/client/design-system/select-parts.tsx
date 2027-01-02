import type { ReactNode } from 'react';
import type { SelectOption } from '#source/client/design-system/select-types';
import { controlsCopy } from '#source/client/texts/controls-texts';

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
        {detail == null ? null : <small className="person-option-role">{detail}</small>}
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
        {count == null ? null : <small className="option-count"> {count}</small>}
      </span>
      <button
        className="multiselect-only"
        onClick={(event) => {
          event.stopPropagation();
          props.onChooseOnly([value]);
        }}
        onMouseUp={(event) => event.stopPropagation()}
        tabIndex={-1}
        type="button"
      >
        {controlsCopy.onlyThis}
      </button>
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
  option: SelectOption;
};

type SelectFaceProps = { children: ReactNode };

type SingleOptionFaceProps = { option: SelectOption };
