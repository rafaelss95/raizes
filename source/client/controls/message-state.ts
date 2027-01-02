import type { NoticeUndo } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { noticeTexts } from '#source/client/texts/controls-texts';

export const messageState = new Store<MessageState>(newMessages());

export function changeMessages(changes: Partial<MessageState>): void {
  messageState.change({ ...messageState.current(), ...changes });
}

export function newMessages(): MessageState {
  return {
    isHintShown: false,
    notice: { isShown: false, text: '', undo: null, undoLabel: noticeTexts.undo },
    toast: { isShown: false, text: '' },
  };
}

type MessageState = { isHintShown: boolean; notice: NoticeMessage; toast: ToastMessage };

type NoticeMessage = NoticeWay & ToastMessage;

type NoticeWay = { undo: NoticeUndo | null; undoLabel: string };

type ToastMessage = { isShown: boolean; text: string };
