import type { ReactNode } from 'react';
import { HeaderTools } from '#source/client/features/page-shell/header-tools';
import { ReadingTools, TreeTools } from '#source/client/features/page-shell/tree-tools';
import { ViewButtons } from '#source/client/features/page-shell/view-buttons';

export enum PageIsland {
  HEADER_TOOLS = 'header-tools',
  READING_TOOLS = 'reading-tools',
  TREE_TOOLS = 'tree-tools',
  VIEW_SWITCH = 'view-switch',
}

export const pageIslands = {
  [PageIsland.HEADER_TOOLS]: <HeaderTools />,
  [PageIsland.READING_TOOLS]: <ReadingTools />,
  [PageIsland.TREE_TOOLS]: <TreeTools />,
  [PageIsland.VIEW_SWITCH]: <ViewButtons />,
} satisfies Record<PageIsland, ReactNode>;
