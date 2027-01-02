import { createContext, use } from 'react';
import { pageAction } from '#source/client/app/page-actions';

const LinkActionsContext = createContext<LinkActions>({
  openDocument: (id) => pageAction('openDocument')(id),
  openPerson: (id) => pageAction('openPerson')(id),
});
export const LinkActionsProvider = LinkActionsContext.Provider;

export function useLinkActions(): LinkActions {
  return use(LinkActionsContext);
}

export type LinkActions = { openDocument: (id: string) => void; openPerson: (id: string) => void };
