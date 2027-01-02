import type { ReactNode } from 'react';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function FileInvitation(props: FileInvitationProps): ReactNode {
  return (
    <label className="photo-choice photo-invitation">
      {props.face}
      <span>
        <Words className="photo-invitation-title" tag={WordsTag.NAME}>
          {props.title}
        </Words>
        <Words className="photo-invitation-hint" tag={WordsTag.NOTE}>
          {props.hint}
        </Words>
      </span>
      <input
        accept={props.accept}
        className="photo-file"
        data-part="file"
        onChange={({ target }) => {
          const [file] = target.files ?? [];
          if (file != null) {
            props.onChoose(file);
          }
        }}
        type="file"
      />
    </label>
  );
}

type FileInvitationProps = {
  accept: string;
  face: ReactNode;
  hint: string;
  onChoose: (file: File) => void;
  title: string;
};
