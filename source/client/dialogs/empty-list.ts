import { sprigHtml } from '#source/client/dialogs/sprig';
import { escapedHtml } from '#source/client/page/dom';

export enum EmptyDrawing {
  BELL = 'bell',
  CALENDAR = 'calendar',
  CHECK = 'check',
  LEAF = 'leaf',
  LENS = 'lens',
  LETTER = 'letter',
  QUESTION = 'question',
}

const drawingPaths = {
  [EmptyDrawing.BELL]:
    '<path d="M-6-2a6 6 0 0 1 12 0c0 5 2 6.500 2 6.500H-8S-6 3-6-2z"/><path d="M-2 8a2.200 2.200 0 0 0 4 0"/>',
  [EmptyDrawing.CALENDAR]:
    '<rect height="15" rx="2" width="17" x="-8.500" y="-7"/><path d="M-8.500-2h17M-4-9.500v4M4-9.500v4"/>',
  [EmptyDrawing.CHECK]: '<circle r="9"/><path d="M-4 .500l3 3 5.500-6"/>',
  [EmptyDrawing.LEAF]: '<path d="M-7 8C-8-3-1-9 9-9 9 2 3 8-5 6"/><path d="M-8 10C-5 4-1 0 4-4"/>',
  [EmptyDrawing.LENS]:
    '<circle cx="-1.500" cy="-1.500" r="6.500"/><path d="M3.500 3.500l5.500 5.500"/>',
  [EmptyDrawing.LETTER]:
    '<rect height="13" rx="2" width="18" x="-9" y="-6.500"/><path d="M-8.500-5L0 2l8.500-7"/>',
  [EmptyDrawing.QUESTION]:
    '<circle r="9"/><path d="M-2.700-2.500a2.700 2.700 0 1 1 4 2.400C.300.500 0 1 0 2"/><path d="M0 4.700v.1"/>',
} satisfies Record<EmptyDrawing, string>;

export function emptyListHtml({ action = '', drawing, hint, title }: EmptyList): string {
  return `<div class="empty-list">${sprigHtml(drawingPaths[drawing])}<b class="empty-title">${escapedHtml(title)}</b><p class="empty-hint">${escapedHtml(hint)}</p>${action}</div>`;
}

export type EmptyList = { action?: string; drawing: EmptyDrawing; hint: string; title: string };
