import type { FamilyDocument } from '#source/client/family/family-types';
import type { ShowProgress } from '#source/client/scenes/dossier/dossier-pages';
import type { DossierChoice } from '#source/client/scenes/dossier/dossier-people';
import type { ZipEntry } from '#source/client/scenes/dossier/zip-file';
import { neededFile } from '#source/client/app/lazy-parts';
import { zipFile } from '#source/client/scenes/dossier/zip-file';
import { ORIGINS_FILE_NAME, originsFileText } from '#source/client/texts/document-origin-texts';
import {
  documentStepText,
  dossierFileName,
  dossierTexts,
  sheetFileName,
} from '#source/client/texts/dossier-texts';
import { MissingSheetError } from '#source/errors/missing-sheet-error';

const PDF_TYPE = 'application/pdf';

export enum DossierFormat {
  PDF = 'pdf',
  ZIP = 'zip',
}

export async function dossierFile(
  format: DossierFormat,
  { choice, name }: DossierOrder,
  showProgress: ShowProgress,
): Promise<DossierFile> {
  const fileName = dossierFileName(name, format);
  switch (format) {
    case DossierFormat.PDF: {
      const { createdDossier } = await neededFile(
        () => import('#source/client/scenes/dossier/dossier-pages'),
      );
      const { bytes, missingCount } = await createdDossier(choice, name, showProgress);
      const file = new File([new Uint8Array(bytes)], fileName, { type: PDF_TYPE });
      return { file, missingCount };
    }
    case DossierFormat.ZIP: {
      const { entries, missingCount } = await pictureEntries(choice.documents, showProgress);
      await showProgress(1, dossierTexts.sewing);
      return { file: zipFile(fileName, entries), missingCount };
    }
  }
}

async function pictureBytes(address: string): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const response = await fetch(address);
    return response.ok ? new Uint8Array(await response.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

async function pictureEntries(
  documents: ReadonlyArray<FamilyDocument>,
  showProgress: ShowProgress,
): Promise<PictureEntries> {
  const entries: ZipEntry[] = [];
  let missingCount = 0;
  for (const [index, { sheets, title, year }] of documents.entries()) {
    await showProgress(index / documents.length, documentStepText(index + 1, documents.length));
    for (const [sheetIndex, { file }] of sheets.entries()) {
      const bytes = await pictureBytes(file);
      const extension = file.split('.').at(-1) ?? '';
      const place = sheetIndex + 1;
      const name = sheetFileName({ count: sheets.length, extension, place, title, year });
      if (bytes == null) {
        missingCount += 1;
      } else {
        entries.push({ bytes, name });
      }
    }
  }
  if (entries.length === 0) {
    throw new MissingSheetError();
  }
  const origins = new TextEncoder().encode(originsFileText(documents));
  return { entries: [{ bytes: origins, name: ORIGINS_FILE_NAME }, ...entries], missingCount };
}

export type DossierFile = { file: File; missingCount: number };

export type DossierOrder = { choice: DossierChoice; name: string };

type PictureEntries = { entries: ReadonlyArray<ZipEntry>; missingCount: number };
