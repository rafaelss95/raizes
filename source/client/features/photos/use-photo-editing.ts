import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { PhotoCrop } from '#source/client/photos/photo-crop';
import type { PhotoPicture } from '#source/client/photos/photo-picture';
import { openWindows, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { StatusTone } from '#source/client/design-system/form';
import { noop } from '#source/client/design-system/noop';
import { chosenFile } from '#source/client/photos/chosen-file';
import { photoRemoval, photoSaving } from '#source/client/photos/photo-changes';
import { centeredCrop } from '#source/client/photos/photo-crop';
import { openedPicture } from '#source/client/photos/photo-picture';
import { photoTexts } from '#source/client/texts/photo-texts';

export function usePhotoEditing(personId: string, onLeave: () => void): PhotoEditing {
  const [isAskingRemoval, setIsAskingRemoval] = useState(false);
  const [status, setStatus] = useState<PhotoStatus | null>(null);
  const [crop, setCrop] = useState<PhotoCrop | null>(null);
  const picture = useChosenPicture((opened) => {
    setStatus(opened == null ? errorStatus(photoTexts.unreadable) : null);
    setCrop(opened == null ? null : centeredCrop(opened.size));
  });
  const { send, whenIdle } = useSending({ onLeave, setStatus });
  return {
    crop,
    handleAskRemoval: () => whenIdle(() => setIsAskingRemoval(true)),
    handleCrop: (change) => setCrop((before) => (before == null ? null : change(before))),
    handleKeep: () =>
      whenIdle(() => {
        setIsAskingRemoval(false);
        setStatus(null);
      }),
    handleLeave: onLeave,
    handleRemove: () => send(() => photoRemoval(personId), photoTexts.removed),
    handleSave: (): void => {
      if (picture != null && crop != null) {
        send(() => photoSaving(personId, picture, crop), photoTexts.saved);
      }
    },
    isAskingRemoval,
    picture,
    status,
  };
}

function errorStatus(text: string): PhotoStatus {
  return { text, tone: StatusTone.ERROR };
}

function useChosenPicture(onOpen: (picture: PhotoPicture | null) => void): PhotoPicture | null {
  const file = useStore(chosenFile);
  const [picture, setPicture] = useState<PhotoPicture | null>(null);
  const showPicture = useEffectEvent((opened: PhotoPicture | null) => {
    onOpen(opened);
    setPicture(opened);
  });
  useEffect(() => {
    if (file == null) {
      return noop;
    }
    const opening: Opening = { address: null, isCurrent: true };
    const openFile = async (): Promise<void> => {
      const opened = await openedPicture(file);
      if (opening.isCurrent) {
        opening.address = opened?.address ?? null;
        showPicture(opened);
      }
    };
    openFile().catch(ignoreFailure);
    return (): void => {
      opening.isCurrent = false;
      if (opening.address != null) {
        URL.revokeObjectURL(opening.address);
      }
    };
  }, [file]);
  return picture;
}

function useSending({ onLeave, setStatus }: SendingTools): Sending {
  const sending = useRef({ isBusy: false, isShown: true });
  useEffect(() => {
    const state = sending.current;
    state.isShown = true;
    return (): void => {
      state.isShown = false;
    };
  }, []);
  const whenIdle = (action: () => void): void => {
    if (!sending.current.isBusy) {
      action();
    }
  };
  const sendNow = async (action: PhotoAction, doneText: string): Promise<void> => {
    sending.current.isBusy = true;
    setStatus({ text: photoTexts.saving, tone: StatusTone.QUIET });
    const failure = await action();
    const isShown = sending.current.isShown && openWindows().has(WindowName.PHOTO);
    sending.current.isBusy = false;
    if (failure == null) {
      showChange(doneText);
    }
    if (isShown) {
      if (failure == null) {
        onLeave();
      } else {
        setStatus(errorStatus(failure));
      }
    } else if (failure != null) {
      pageAction('showToast')(failure);
    }
  };
  return {
    send: (action, doneText) =>
      whenIdle(() => {
        sendNow(action, doneText).catch(ignoreFailure);
      }),
    whenIdle,
  };
}

function showChange(doneText: string): void {
  pageAction('render')(false);
  pageAction('renderPanel')();
  pageAction('showToast')(doneText);
}

type Opening = { address: string | null; isCurrent: boolean };

type PhotoAction = () => Promise<string | null>;

export type PhotoEditing = {
  crop: PhotoCrop | null;
  handleAskRemoval: () => void;
  handleCrop: (change: (crop: PhotoCrop) => PhotoCrop) => void;
  handleKeep: () => void;
  handleLeave: () => void;
  handleRemove: () => void;
  handleSave: () => void;
  isAskingRemoval: boolean;
  picture: PhotoPicture | null;
  status: PhotoStatus | null;
};

export type PhotoStatus = { text: string; tone: StatusTone };

type Sending = {
  send: (action: PhotoAction, doneText: string) => void;
  whenIdle: (action: () => void) => void;
};

type SendingTools = { onLeave: () => void; setStatus: (status: PhotoStatus | null) => void };
