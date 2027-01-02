import type { RefCallback, RefObject } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { WindowName } from '#source/client/app/open-windows';
import type { WrittenForm } from '#source/client/forms/written-form';
import { closeWindow } from '#source/client/app/open-windows';
import { StatusTone } from '#source/client/design-system/form';
import { useCloseGuard } from '#source/client/design-system/window-frame';
import { submittedForm } from '#source/client/forms/written-form';
import { confirmDiscard, watchScreenForm } from '#source/client/windows/discard-confirmation';

const quietStatus: ShownStatus = { text: '', tone: StatusTone.QUIET };

export function useFormWindow(name: WindowName): FormWindow {
  const form = useRef<HTMLFormElement>(null);
  const isOpen = useOpenMark();
  const [status, setStatus] = useState(quietStatus);
  const { isChanged, remember } = useStartValues(form);
  const reference = useCallback(
    (element: HTMLFormElement | null) => {
      form.current = element;
      remember();
      setStatus(quietStatus);
    },
    [remember],
  );
  const leave = useCallback(() => {
    form.current = null;
    isOpen.current = false;
    closeWindow(name);
  }, [isOpen, name]);
  useCloseGuard(useCallback(() => !confirmDiscard(name, leave), [leave, name]));
  useEffect(() => watchScreenForm(name, isChanged), [isChanged, name]);
  const save = useSaving({ isOpen, leave, setStatus });
  return {
    leaveForm: (onLeave) => leaveForm(name, form, onLeave),
    reference,
    save,
    showProblem: (text, fieldName): void => {
      setStatus({ text, tone: StatusTone.ERROR });
      focusField(form.current, fieldName);
    },
    status,
    written: () => (form.current == null ? new Map<string, string>() : submittedForm(form.current)),
  };
}

function focusField(form: HTMLFormElement | null, name: string | null): void {
  const field = name == null ? null : form?.elements.namedItem(name);
  if (field instanceof HTMLElement) {
    field.closest('details')?.setAttribute('open', '');
    field.focus();
  }
}

function leaveForm(name: WindowName, form: FormReference, onLeave: () => void): void {
  const discard = (): void => {
    Object.assign(form, { current: null });
    onLeave();
  };
  if (!confirmDiscard(name, discard)) {
    discard();
  }
}

function useOpenMark(): RefObject<boolean> {
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = true;
    return (): void => {
      isOpen.current = false;
    };
  }, []);
  return isOpen;
}

function useSaving({ isOpen, leave, setStatus }: SavingWindow): FormWindow['save'] {
  const isBusy = useRef(false);
  return async (send, savingText) => {
    if (isBusy.current) {
      return false;
    }
    isBusy.current = true;
    setStatus({ text: savingText, tone: StatusTone.QUIET });
    const failure = await send();
    isBusy.current = false;
    if (!isOpen.current) {
      return false;
    }
    if (failure == null) {
      leave();
      return true;
    }
    setStatus({ text: failure, tone: StatusTone.ERROR });
    return false;
  };
}

function useStartValues(form: FormReference): StartValues {
  const startValues = useRef('');
  const remember = useCallback(() => {
    startValues.current = valuesOf(form.current);
  }, [form]);
  const isChanged = useCallback(
    () => form.current != null && valuesOf(form.current) !== startValues.current,
    [form],
  );
  return { isChanged, remember };
}

function valuesOf(form: HTMLFormElement | null): string {
  return form == null ? '' : JSON.stringify([...submittedForm(form)]);
}

type FormReference = RefObject<HTMLFormElement | null>;

export type FormWindow = {
  leaveForm: (onLeave: () => void) => void;
  reference: RefCallback<HTMLFormElement>;
  save: (send: () => Promise<string | null>, savingText: string) => Promise<boolean>;
  showProblem: (text: string, fieldName: string | null) => void;
  status: ShownStatus;
  written: () => WrittenForm;
};

type SavingWindow = {
  isOpen: RefObject<boolean>;
  leave: () => void;
  setStatus: (status: ShownStatus) => void;
};

export type ShownStatus = { text: string; tone: StatusTone };

type StartValues = { isChanged: () => boolean; remember: () => void };
