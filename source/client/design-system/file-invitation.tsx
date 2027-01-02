import type { ReactNode } from 'react';

export function FileInvitation(props: FileInvitationProps): ReactNode {
  return (
    <label className="photo-choice photo-invitation">
      {props.face}
      <span>
        <b className="photo-invitation-title">{props.title}</b>
        <small className="photo-invitation-hint">{props.hint}</small>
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
