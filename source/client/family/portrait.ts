export enum PortraitKind {
  IMAGINED = 'imagined',
  PHOTO = 'photo',
}

export type Handwriting = {
  documentId: string;
  inks: ReadonlyArray<string>;
  sentence?: string;
  strip: string;
};

export type Portrait = {
  address?: string;
  credit?: string;
  detail?: string;
  file: string;
  kind: PortraitKind;
};
