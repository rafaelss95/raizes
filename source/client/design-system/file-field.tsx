import type { ReactNode } from 'react';

export function FileField(props: FileFieldProps): ReactNode {
  return (
    <input
      accept={props.accept}
      aria-label={props.label}
      className="photo-file"
      data-part="file"
      id={props.id}
      onChange={({ target }) => {
        const [file] = target.files ?? [];
        if (file != null) {
          props.onChoose(file);
        }
      }}
      type="file"
    />
  );
}

export function FileButton(props: FileButtonProps): ReactNode {
  return (
    <label className="button field-label photo-choice primary">
      {props.children}
      <FileField accept={props.accept} onChoose={props.onChoose} />
    </label>
  );
}

type ButtonText = { children: ReactNode };

type ChosenFile = { accept: string; onChoose: (file: File) => void };

type FieldLabel = { label?: string | undefined };

type FieldPlace = { id?: string | undefined };

type FileButtonProps = ButtonText & ChosenFile;

type FileFieldProps = ChosenFile & FieldLabel & FieldPlace;
