import type { ReactNode } from 'react';
import { screenIconPaths } from '#source/client/design-system/screen-icon-paths';

const menuLines = ['M4 7h16', 'M4 12h16', 'M4 17h16'] as const;

export enum ToolIconName {
  ADD = 'add',
  BELL = 'bell',
  MENU = 'menu',
  SEARCH = 'search',
}

const drawings = {
  [ToolIconName.ADD]: <path d={screenIconPaths.plus} />,
  [ToolIconName.BELL]: <path d={screenIconPaths.bell} />,
  [ToolIconName.MENU]: menuLines.map((line) => <path className="menu-line" d={line} key={line} />),
  [ToolIconName.SEARCH]: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="M15.3 15.3l5.2 5.2" />
    </>
  ),
} satisfies Record<ToolIconName, ReactNode>;
const weights = {
  [ToolIconName.ADD]: 1.9,
  [ToolIconName.BELL]: 1.8,
  [ToolIconName.MENU]: 1.8,
  [ToolIconName.SEARCH]: 1.8,
} satisfies Record<ToolIconName, number>;

export function ToolIcon({ name, size }: ToolIconProps): ReactNode {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={weights[name]}
      viewBox="0 0 24 24"
      width={size}
    >
      {drawings[name]}
    </svg>
  );
}

type ToolIconProps = { name: ToolIconName; size: number };
