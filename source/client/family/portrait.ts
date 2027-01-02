export enum PortraitKind {
  IMAGINED = 'imagined',
  PHOTO = 'photo',
}

export type Portrait = {
  address?: string;
  credit?: string;
  detail?: string;
  file: string;
  kind: PortraitKind;
};
