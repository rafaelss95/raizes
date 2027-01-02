import type { RefCallback } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { WindowName } from '#source/client/app/open-windows';
import { closeWindow } from '#source/client/app/open-windows';
import { StatusTone } from '#source/client/design-system/form';
import { useCloseGuard } from '#source/client/design-system/window-frame';
import { submittedForm } from '#source/client/forms/written-form';
import { confirmDiscard, watchScreenForm } from '#source/client/windows/discard-confirmation';

const quietStatus: ShownStatus = { text: '', tone: StatusTone.QUIET };

export function useFormWindow(name: WindowName): FormWindow {
  const form = useRef<HTMLFormElement>(null);
  const startValues = useRef('');
  const isBusy = useRef(false);
  const [status, setStatus] = useState(quietStatus);
  const reference = useCallback((element: HTMLFormElement | null) => {
    form.current = element;
    startValues.current = element == null ? '' : valuesOf(element);
  }, []);
  const isChanged = useCallback(
    () => form.current != null && valuesOf(form.current) !== startValues.current,
    [],
  );
  const leave = useCallback(() => {
    form.current = null;
    closeWindow(name);
  }, [name]);
  useCloseGuard(useCallback(() => !confirmDiscard(name, leave), [leave, name]));
  useEffect(() => watchScreenForm(name, isChanged), [isChanged, name]);
  const save = async (send: () => Promise<string | null>, savingText: string): Promise<boolean> => {
    if (isBusy.current) {
      return false;
    }
    isBusy.current = true;
    setStatus({ text: savingText, tone: StatusTone.QUIET });
    const failure = await send();
    isBusy.current = false;
    if (form.current == null) {
      return false;
    }
    if (failure == null) {
      leave();
      return true;
    }
    setStatus({ text: failure, tone: StatusTone.ERROR });
    return false;
  };
  const showProblem = (text: string, fieldName: string | null): void => {
    setStatus({ text, tone: StatusTone.ERROR });
    const field = fieldName == null ? null : form.current?.elements.namedItem(fieldName);
    if (field instanceof HTMLElement) {
      field.focus();
    }
  };
  return { reference, save, showProblem, status };
}

function valuesOf(form: HTMLFormElement): string {
  return JSON.stringify([...submittedForm(form)]);
}

type FormWindow = {
  reference: RefCallback<HTMLFormElement>;
  save: (send: () => Promise<string | null>, savingText: string) => Promise<boolean>;
  showProblem: (text: string, fieldName: string | null) => void;
  status: ShownStatus;
};

export type ShownStatus = { text: string; tone: StatusTone };
