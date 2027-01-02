import type { ReactNode } from 'react';

export enum OptionSubject {
  DESCENDANTS = 'descendants',
  FAMILY_SHEET = 'family-sheet',
  FILE = 'file',
  FOLDER = 'folder',
  PICTURE = 'picture',
  PRINTER = 'printer',
}

const drawings = {
  [OptionSubject.DESCENDANTS]: (
    <>
      <circle cx="12" cy="5.500" r="2.300" />
      <circle cx="5.500" cy="18.500" r="2.300" />
      <circle cx="12" cy="18.500" r="2.300" />
      <circle cx="18.500" cy="18.500" r="2.300" />
      <path d="M12 7.800v8.400M5.500 16.200V12h13v4.200" />
    </>
  ),
  [OptionSubject.FAMILY_SHEET]: (
    <>
      <path d="M5.500 3.500h13v17h-13z" />
      <circle cx="9.800" cy="8" r="1.500" />
      <circle cx="14.200" cy="8" r="1.500" />
      <path d="M8.500 12.500h7M8.500 15h7M8.500 17.500h4.500" />
    </>
  ),
  [OptionSubject.FILE]: (
    <>
      <path d="M13.500 3.500H6v17h12V8zM13.500 3.500V8H18" />
      <path d="M12 11v6M9.500 14.500L12 17l2.500-2.500" />
    </>
  ),
  [OptionSubject.FOLDER]: (
    <>
      <path d="M3.500 7.500V19h17V7.500h-8L10.500 5h-7z" />
      <path d="M8 12h8M8 15.500h5" />
    </>
  ),
  [OptionSubject.PICTURE]: (
    <>
      <rect height="16" rx="2.500" width="16" x="4" y="4" />
      <path d="M4.500 17l4.500-4.500 3.500 3.500 3-3 4 4" />
      <circle cx="9" cy="8.800" r="1.400" />
    </>
  ),
  [OptionSubject.PRINTER]: (
    <>
      <path d="M7 8.500V4h10v4.500M7 16.500H4.500v-8h15v8H17" />
      <path d="M7 13.500h10V20H7z" />
    </>
  ),
} satisfies Record<OptionSubject, ReactNode>;

export function OptionDrawing({ subject }: OptionDrawingProps): ReactNode {
  return (
    <svg aria-hidden="true" className="option-drawing" viewBox="0 0 24 24">
      {drawings[subject]}
    </svg>
  );
}

type OptionDrawingProps = { subject: OptionSubject };
