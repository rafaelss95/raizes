import type { FoundDocument } from '#source/client/search/found-documents';
import { Store } from '#source/client/app/store';

export const foundList = new Store<FoundList | null>(null);

type FoundList = { documents: ReadonlyArray<FoundDocument>; searchText: string };
