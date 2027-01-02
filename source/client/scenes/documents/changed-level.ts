import type { DocumentAccess } from '#source/client/family/document-access';
import { pageAction } from '#source/client/app/page-actions';
import { isReservedDocument } from '#source/client/family/document-access';
import { saveDocumentLevel } from '#source/client/scenes/documents/documents-client';
import { documentLevelTexts } from '#source/client/texts/documents-texts';
import { changeDocuments } from '#source/client/tree-changes/changes-store';

export async function changedLevel(id: string, access: DocumentAccess): Promise<boolean> {
  const failure = await saveDocumentLevel(id, access);
  if (failure == null) {
    changeDocuments((document) => (document.id === id ? { ...document, access } : document));
    pageAction('renderPanel')();
  }
  const { openToFamily, savedReserved } = documentLevelTexts;
  const saved = isReservedDocument({ access }) ? savedReserved : openToFamily;
  pageAction('showToast')(failure ?? saved);
  return failure == null;
}
