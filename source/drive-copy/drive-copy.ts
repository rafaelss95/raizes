import { createHash } from 'node:crypto';
import type { Family } from '#source/client/family/family-types';
import type { DriveDocument } from '#source/drive-copy/drive-documents';
import type { DriveReceiver } from '#source/drive-copy/drive-receiver';
import { documentPdf } from '#source/drive-copy/document-pdf';
import { driveCopyTexts } from '#source/drive-copy/drive-copy-texts';
import { driveDocuments } from '#source/drive-copy/drive-documents';
import { driveIndexHtml } from '#source/drive-copy/drive-index';

export async function copyToDrive(
  family: Family,
  receiver: DriveReceiver,
  pictures: PictureReader,
  now: Date,
): Promise<DriveCopyResult> {
  const documents = driveDocuments(family);
  const stored = await receiver.list();
  const driveIds = new Map<string, string>();
  let sentCount = 0;
  for (const document of documents) {
    const digest = documentDigest(document, pictures);
    const storedFile = stored.get(document.id);
    if (storedFile?.digest === digest) {
      driveIds.set(document.id, storedFile.driveId);
      continue;
    }
    const jpegs = await Promise.all(document.pictures.map((path) => pictures.jpeg(path)));
    const content = await documentPdf(jpegs);
    const driveId = await receiver.saveFile({
      content,
      digest,
      id: document.id,
      name: document.fileName,
    });
    driveIds.set(document.id, driveId);
    sentCount += 1;
  }
  await receiver.saveIndex(driveCopyTexts.title, driveIndexHtml(documents, driveIds, now));
  const leftCount = [...stored.keys()].filter((id) => !driveIds.has(id)).length;
  return { documentCount: documents.length, leftCount, sentCount };
}

function documentDigest(document: DriveDocument, pictures: PictureReader): string {
  const hash = createHash('sha256').update(document.fileName);
  for (const path of document.pictures) {
    hash.update(pictures.original(path));
  }
  return hash.digest('hex');
}

export type DriveCopyResult = { documentCount: number; leftCount: number; sentCount: number };

export type PictureReader = {
  jpeg: (path: string) => Promise<Uint8Array>;
  original: (path: string) => Uint8Array;
};
