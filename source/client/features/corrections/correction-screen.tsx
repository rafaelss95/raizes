import type { ReactNode } from 'react';
import { useId, useLayoutEffect, useMemo, useRef } from 'react';
import type { Corrected } from '#source/client/corrections/correction-flow';
import type { FormWindow } from '#source/client/features/common/form-window';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { roleStore } from '#source/client/access/access-role';
import { WindowName } from '#source/client/app/open-windows';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import {
  correctedText,
  isDirectCorrection,
  correctionStore,
  problemWith,
  saveCorrection,
  sendCorrection,
  showCorrected,
} from '#source/client/corrections/correction-flow';
import { Button, ButtonKind, ButtonLook } from '#source/client/design-system/button';
import { Form, FormMessage } from '#source/client/design-system/form';
import { FormSize } from '#source/client/design-system/form-size';
import { WindowHeight, WindowLayer } from '#source/client/design-system/window';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { useFormWindow } from '#source/client/features/common/form-window';
import { PageWindow } from '#source/client/features/common/page-window';
import {
  CorrectionFields,
  NOTE_FIELD,
  TEXT_FIELD,
} from '#source/client/features/corrections/correction-fields';
import { nameFieldIdIn, senderNameIn } from '#source/client/forms/sender-choice';
import { textIn } from '#source/client/forms/written-form';
import { correctionTexts, correctionTitle } from '#source/client/texts/correction-texts';
import { formCopy } from '#source/client/texts/forms-texts';

export function CorrectionScreen({ value }: ScreenProps): ReactNode {
  const { openNumber, suggestion } = useStore(correctionStore);
  return <OpenedCorrection key={openNumber} suggestion={suggestion} value={value} />;
}

function CorrectionWindow({ corrected, suggestion }: CorrectionWindowProps): ReactNode {
  const formId = useId();
  const form = useFormWindow(WindowName.CORRECTION);
  const { isSaving, startAgain, status, written } = form;
  const { current, isDirect } = corrected;
  const startText = (suggestion?.message ?? current).trim();
  const shownRight = useRef(isDirect);
  useLayoutEffect(() => {
    const isNew = shownRight.current !== isDirect;
    shownRight.current = isDirect;
    if (isNew && textIn(written(), TEXT_FIELD) === startText) {
      startAgain();
    }
  }, [isDirect, startAgain, startText, written]);
  return (
    <PageWindow
      foot={
        <Button
          formId={formId}
          isDisabled={isSaving}
          kind={ButtonKind.SUBMIT}
          look={ButtonLook.PRIMARY}
        >
          {sendText(corrected, suggestion)}
        </Button>
      }
      height={WindowHeight.STEADY}
      isLive
      layer={WindowLayer.ABOVE}
      mark={<AdminBadge />}
      title={correctionTitle(corrected.part)}
    >
      <Form
        id={formId}
        onSubmit={() => {
          send({ corrected, form, formId, suggestion }).catch(ignoreFailure);
        }}
        reference={form.reference}
        size={FormSize.SMALL}
      >
        <CorrectionFields corrected={corrected} formId={formId} suggestion={suggestion} />
        <FormMessage text={status.text} tone={status.tone} />
      </Form>
    </PageWindow>
  );
}

function OpenedCorrection({ suggestion, value }: OpenedCorrectionProps): ReactNode {
  const opened = useMemo(() => correctedText(value), [value]);
  useStore(roleStore);
  return opened == null ? null : (
    <CorrectionWindow
      corrected={{ ...opened, isDirect: isDirectCorrection(opened.documentId) }}
      suggestion={suggestion}
    />
  );
}

async function save({ corrected, form, suggestion }: Correction, text: string): Promise<void> {
  const note = textIn(form.written(), NOTE_FIELD);
  const saved = { note, suggestionId: suggestion?.id ?? '', text };
  if (await form.save(() => saveCorrection(corrected, saved), formCopy.saving)) {
    showCorrected(corrected.documentId, suggestion);
  }
}

async function send(correction: Correction): Promise<void> {
  const { corrected, form } = correction;
  const text = textIn(form.written(), TEXT_FIELD);
  const problem = problemWith(corrected, text);
  if (problem != null) {
    form.showProblem(problem, null);
    return;
  }
  await (corrected.isDirect ? save(correction, text) : suggest(correction, text));
}

function sendText({ isDirect }: Corrected, suggestion: FamilySuggestion | null): string {
  if (!isDirect) {
    return correctionTexts.send;
  }
  return suggestion == null ? correctionTexts.save : correctionTexts.approve;
}

async function suggest({ corrected, form, formId }: Correction, text: string): Promise<void> {
  const written = form.written();
  const author = senderNameIn(written);
  if (author.length === 0) {
    form.showProblem(formCopy.nameMissing, nameFieldIdIn(written, formId));
    return;
  }
  await form.save(() => sendCorrection(corrected, { author, text }), formCopy.saving, TEXT_FIELD);
}

type Correction = CorrectionWindowProps & CorrectionForm;

type CorrectionForm = { form: FormWindow; formId: string };

type CorrectionWindowProps = { corrected: Corrected; suggestion: FamilySuggestion | null };

type OpenedCorrectionProps = { suggestion: FamilySuggestion | null; value: string };
