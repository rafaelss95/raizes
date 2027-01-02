import type { RefObject } from 'react';
import { useEffect, useRef, useState } from 'react';
import type { MadeFile } from '#source/client/design-system/file-desk';
import type { DossierFormat, DossierOrder } from '#source/client/scenes/dossier/dossier-files';
import { explainMissingFile } from '#source/client/app/lazy-parts';
import { shownAddress } from '#source/client/app/page-address';
import { ignoreFailure } from '#source/client/controls/elements';
import { FileStage } from '#source/client/design-system/file-desk';
import { dossierFile } from '#source/client/scenes/dossier/dossier-files';
import { dossierTexts, readyWithMissingText } from '#source/client/texts/dossier-texts';
import { MissingFileError } from '#source/errors/missing-file-error';

export function useDossierFile(format: DossierFormat, order: DossierOrder): DossierWork {
  const [made, setMade] = useState<MadeFile | null>(null);
  const closing = useClosing();
  useForgottenAddress(made != null && 'address' in made ? made.address : null);
  const handleCreate = (): void => {
    const signal = closing.current?.signal;
    if (signal?.aborted !== false) {
      return;
    }
    const onRetry = handleCreate;
    createFile({ format, onRetry, order, setMade, signal }).catch(ignoreFailure);
  };
  return { handleCreate, made };
}

async function createFile(creation: Creation): Promise<void> {
  const { onRetry, setMade, signal } = creation;
  setMade({ share: 0, stage: FileStage.WORKING, text: dossierTexts.preparing });
  try {
    setMade(await createdFile(creation));
  } catch (error) {
    if (signal.aborted) {
      return;
    }
    setMade({ stage: FileStage.FAILED, text: dossierTexts.failure });
    if (error instanceof MissingFileError) {
      await explainMissingFile({ address: shownAddress, onRetry });
    }
  }
}

async function createdFile({ format, order, setMade, signal }: Creation): Promise<MadeFile> {
  const { file, missingCount } = await dossierFile(format, order, async (share, text) => {
    signal.throwIfAborted();
    setMade({ share, stage: FileStage.WORKING, text });
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
  signal.throwIfAborted();
  return {
    address: URL.createObjectURL(file),
    name: file.name,
    stage: FileStage.READY,
    text: readyWithMissingText(missingCount),
  };
}

function useClosing(): RefObject<AbortController | null> {
  const closing = useRef<AbortController>(null);
  useEffect(() => {
    const control = new AbortController();
    closing.current = control;
    return (): void => control.abort();
  }, []);
  return closing;
}

function useForgottenAddress(address: string | null): void {
  useEffect(
    () => (): void => {
      if (address != null) {
        URL.revokeObjectURL(address);
      }
    },
    [address],
  );
}

type Creation = {
  format: DossierFormat;
  onRetry: () => void;
  order: DossierOrder;
  setMade: (made: MadeFile) => void;
  signal: AbortSignal;
};

type DossierWork = { handleCreate: () => void; made: MadeFile | null };
