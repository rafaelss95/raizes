import type { ReactNode } from 'react';
import '#source/client/design-system/action-icon.css';

export enum ActionIconName {
  BROKEN_TREE = 'broken-tree',
  CUBE = 'cube',
  EYE = 'eye',
  FOLDER = 'folder',
  LINK = 'link',
  PEN = 'pen',
  PEOPLE = 'people',
  PERSON_CARD = 'person-card',
  SHEET = 'sheet',
  TREE = 'tree',
}

const shapes = {
  [ActionIconName.BROKEN_TREE]: (
    <>
      <circle cx="12" cy="5.5" r="2.3" strokeDasharray="1.6 1.6" />
      <circle cx="6.5" cy="18.5" r="2.3" />
      <circle cx="17.5" cy="18.5" r="2.3" />
      <path d="M6.5 16.2v-2.7M17.5 16.2v-2.7" />
    </>
  ),
  [ActionIconName.CUBE]: (
    <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5" />
  ),
  [ActionIconName.EYE]: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  [ActionIconName.FOLDER]: <path d="M3.5 7.5V19h17V7.5h-8L10.5 5h-7zM8 12h8M8 15.5h5" />,
  [ActionIconName.LINK]: (
    <path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1" />
  ),
  [ActionIconName.PEN]: (
    <path d="M4 20l1.1-4.3L16.3 4.5a2.2 2.2 0 0 1 3.2 3.2L8.3 18.9zM14.3 6.5l3.2 3.2" />
  ),
  [ActionIconName.PEOPLE]: (
    <>
      <path d="M16 20.5v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1.5" />
      <circle cx="9" cy="7.5" r="3.8" />
      <path d="M22 20.5v-1.5a4 4 0 0 0-3-3.87M16 3.83a3.8 3.8 0 0 1 0 7.35" />
    </>
  ),
  [ActionIconName.PERSON_CARD]: (
    <>
      <rect height="16" rx="3" width="16" x="4" y="4" />
      <circle cx="12" cy="10" r="2.3" />
      <path d="M8 16.5c.6-2 2-3 4-3s3.4 1 4 3" />
    </>
  ),
  [ActionIconName.SHEET]: (
    <>
      <path d="M5.5 3.5h13v17h-13z" />
      <circle cx="9.8" cy="8" r="1.5" />
      <circle cx="14.2" cy="8" r="1.5" />
      <path d="M8.5 12.5h7M8.5 15h7M8.5 17.5h4.5" />
    </>
  ),
  [ActionIconName.TREE]: (
    <>
      <circle cx="12" cy="5.5" r="2.3" />
      <circle cx="5.5" cy="18.5" r="2.3" />
      <circle cx="12" cy="18.5" r="2.3" />
      <circle cx="18.5" cy="18.5" r="2.3" />
      <path d="M12 7.8v8.4M5.5 16.2V12h13v4.2" />
    </>
  ),
} satisfies Record<ActionIconName, ReactNode>;

export function ActionIcon(props: ActionIconProps): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="action-icon"
      fill="none"
      height="19"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width="19"
    >
      {shapes[props.name]}
    </svg>
  );
}

type ActionIconProps = { name: ActionIconName };
