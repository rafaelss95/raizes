import type { ReactNode } from 'react';
import { FileField } from '#source/client/design-system/file-field';

export function FileInvitation(props: FileInvitationProps): ReactNode {
  return (
    <label className="photo-choice photo-invitation">
      {props.face}
      <span>
        <b className="photo-invitation-title">{props.title}</b>
        <small className="photo-invitation-hint">{props.hint}</small>
      </span>
      <FileField accept={props.accept} onChoose={props.onChoose} />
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
