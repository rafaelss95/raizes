export enum PictureView {
  LARGE = 'large',
  PHRASE = 'phrase',
  WHOLE = 'whole',
}

export function pictureViewOrNull(value: unknown): PictureView | null {
  return Object.values(PictureView).find((view) => view === value) ?? null;
}
