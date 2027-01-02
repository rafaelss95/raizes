import type { ReactNode } from 'react';
import { ClipIcon } from '#source/client/design-system/icon';

export function FileChoice(props: FileChoiceProps): ReactNode {
  return (
    <label className="field-label file-choice">
      <ClipIcon />
      <span>{props.text}</span>
      <input
        accept={props.kinds}
        className="file-choice-input"
        multiple
        onChange={({ currentTarget }) => props.onChoose([...(currentTarget.files ?? [])])}
        type="file"
      />
    </label>
  );
}

type FileChoiceProps = {
  kinds: string;
  onChoose: (files: ReadonlyArray<File>) => void;
  text: string;
};
