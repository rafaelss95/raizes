export enum BookPart {
  DOCUMENTS = 'documents',
  INDEX = 'index',
  PEOPLE = 'people',
  STORIES = 'stories',
  TREE = 'tree',
}

export const bookOrder = [
  BookPart.TREE,
  BookPart.STORIES,
  BookPart.PEOPLE,
  BookPart.DOCUMENTS,
  BookPart.INDEX,
];
export const pickedParts = [BookPart.DOCUMENTS, BookPart.PEOPLE] as const;

export enum BookFont {
  BOLD = 'bold',
  ITALIC = 'italic',
  REGULAR = 'regular',
}

export enum TextAlign {
  CENTER = 'center',
  END = 'end',
  START = 'start',
}

export const bookColors = {
  accent: '#2d5a3d',
  cream: '#f6eedd',
  doubt: '#875d00',
  faint: '#8b949e',
  gold: '#f3cf86',
  ink: '#1f2328',
  night: '#172a23',
  paper: '#fcfbf8',
  rule: '#d9d7d0',
  sheet: '#ffffff',
  soft: '#57606a',
  soot: '#17120d',
  success: '#1a7f37',
  warning: '#bf8700',
};
export const pageSize: PageSize = {
  background: bookColors.paper,
  bottom: 56,
  height: 680,
  side: 50,
  top: 60,
  width: 482,
};
export const printedPageSize: PageSize = {
  background: bookColors.sheet,
  bottom: 52,
  height: 842,
  side: 44,
  top: 44,
  width: 595,
};
export const CONTENT_WIDTH_IN_POINTS = pageSize.width - pageSize.side * 2;
export const textStyles = {
  body: { color: bookColors.ink, font: BookFont.REGULAR, lineHeight: 16, size: 11.5 },
  caption: { color: bookColors.soft, font: BookFont.ITALIC, lineHeight: 13, size: 10 },
  heading: { color: bookColors.ink, font: BookFont.BOLD, lineHeight: 30, size: 24 },
  label: { color: bookColors.soft, font: BookFont.REGULAR, lineHeight: 14, size: 10 },
  origin: { color: bookColors.soft, font: BookFont.REGULAR, lineHeight: 10, size: 7.5 },
  section: { color: bookColors.accent, font: BookFont.BOLD, lineHeight: 18, size: 13 },
} satisfies Record<string, TextStyle>;

export function bookPartOf(value: string | null | undefined): BookPart | null {
  return bookOrder.find((part) => part === value) ?? null;
}

export function isPicked(part: BookPart): part is PickedPart {
  return pickedParts.some((picked) => picked === part);
}

export function pickedPartOf(value: string | null | undefined): PickedPart | null {
  return pickedParts.find((part) => part === value) ?? null;
}

export type BookChoice = {
  documentIds: ReadonlySet<string>;
  parts: ReadonlySet<BookPart>;
  personIds: ReadonlySet<string>;
};

export type PageSize = {
  background: string;
  bottom: number;
  height: number;
  side: number;
  top: number;
  width: number;
};

export type PickedPart = BookPart.DOCUMENTS | BookPart.PEOPLE;

export type TextPlace = { align?: TextAlign; width: number; x: number };

export type TextStyle = { color: string; font: BookFont; lineHeight: number; size: number };
