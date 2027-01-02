import { registerPageActions } from '#source/client/app/page-actions';
import { foundDocuments } from '#source/client/search/found-documents';
import { foundList } from '#source/client/search/found-list';
import { searchedWords } from '#source/client/search/found-words';

export function startSearchDocuments(): void {
  registerPageActions({ showFoundDocuments });
}

function showFoundDocuments(searchText: string): void {
  foundList.change({ documents: foundDocuments(searchedWords(searchText)), searchText });
}
