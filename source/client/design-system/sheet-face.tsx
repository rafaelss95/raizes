import type { ReactNode } from 'react';
import { useId } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { FileField } from '#source/client/design-system/file-field';
import '#source/client/design-system/sheet-face.css';
import { CameraMark } from '#source/client/design-system/sheet-marks';

function FaceCamera(props: FaceFileProps): ReactNode {
  const id = useId();
  return (
    <label className="photo-camera" htmlFor={id}>
      <CameraMark />
      <FileField accept={props.accept} id={id} label={props.label} onChoose={props.onChoose} />
    </label>
  );
}

function FaceChoice(props: FaceChoiceProps): ReactNode {
  return (
    <label className="photo-choice sheet-face">
      {props.children}
      <CameraMark />
      <FileField accept={props.accept} label={props.label} onChoose={props.onChoose} />
    </label>
  );
}

function FaceRoot(props: FaceRootProps): ReactNode {
  return <span className="sheet-face">{props.children}</span>;
}

function FaceView(props: FaceViewProps): ReactNode {
  return (
    <Pressable
      className="camera-button"
      label={props.label}
      onPress={props.onPress}
      part="open-photo"
    >
      {props.children}
    </Pressable>
  );
}

export const SheetFace = {
  Camera: FaceCamera,
  Choice: FaceChoice,
  Root: FaceRoot,
  View: FaceView,
} as const;

type FaceChoiceProps = FaceFileProps & FaceRootProps;

type FaceFileProps = { accept: string; label: string; onChoose: (file: File) => void };

type FaceRootProps = { children: ReactNode };

type FaceViewProps = { children: ReactNode; label: string; onPress: () => void };
