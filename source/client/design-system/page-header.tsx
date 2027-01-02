import type { ReactNode } from 'react';
import type { ToolIconName } from '#source/client/design-system/tool-icon';
import { ToolIcon } from '#source/client/design-system/tool-icon';

export const PageHeader = { Actions, Filters, Place, Root, Search, Tool } as const;

export enum HeaderToolLook {
  MENU = 'menu',
  PLAIN = 'plain',
  SEARCH = 'search',
  SUGGESTION = 'suggestion',
}

export enum HeaderPlace {
  BELL = 'bell',
  MENU = 'menu',
}

const lookClasses = {
  [HeaderToolLook.MENU]: 'button icon-button menu-button',
  [HeaderToolLook.PLAIN]: 'button icon-button',
  [HeaderToolLook.SEARCH]: 'button icon-button search-button',
  [HeaderToolLook.SUGGESTION]: 'button icon-button suggestion-button',
} satisfies Record<HeaderToolLook, string>;
const placeClasses = new Map([[HeaderPlace.MENU, 'menu']]);

function Actions(props: ContentProps): ReactNode {
  return <div className="header-actions">{props.children}</div>;
}

function Filters(props: FiltersProps): ReactNode {
  return (
    <button
      aria-controls="filters-drawer"
      aria-expanded={props.isOpen}
      aria-label={props.label}
      className="button filters-button"
      data-element="filters-button"
      hidden={props.isHidden}
      onClick={props.onPress}
      type="button"
    >
      {props.children}
      <span className="filters-badge" data-element="filters-badge" hidden={props.count == null}>
        {props.count}
      </span>
    </button>
  );
}

function Place(props: PlaceProps): ReactNode {
  return (
    <div className={placeClasses.get(props.name)} data-element={props.name}>
      {props.children}
    </div>
  );
}

function Root(props: ContentProps): ReactNode {
  return (
    <header className="page-header" data-element="page-header">
      {props.children}
    </header>
  );
}

function Search(props: SearchProps): ReactNode {
  return (
    <button
      aria-haspopup="dialog"
      aria-label={props.label}
      className="search-trigger"
      data-element="search-trigger"
      onClick={props.onPress}
      type="button"
    >
      <ToolIcon name={props.icon} size={16} />
      <span className="search-trigger-text">{props.label}</span>
      <kbd className="search-key" data-element="search-shortcut">
        {props.shortcut}
      </kbd>
    </button>
  );
}

function Tool(props: ToolProps): ReactNode {
  return (
    <button
      aria-controls={props.controls}
      aria-expanded={props.isExpanded}
      aria-haspopup={props.hasWindow === true ? 'dialog' : undefined}
      aria-label={props.label}
      className={lookClasses[props.look]}
      data-element={props.name}
      data-family-only={props.isFamilyOnly === true ? '' : undefined}
      data-label={props.label}
      onClick={props.onPress}
      type="button"
    >
      <ToolIcon name={props.icon} size={19} />
    </button>
  );
}

type ContentProps = { children: ReactNode };

type FiltersProps = {
  children: string;
  count: string | null;
  isHidden: boolean;
  isOpen: boolean;
  label: string;
  onPress: () => void;
};

type PlaceName = { name: HeaderPlace };

type PlaceProps = ContentProps & PlaceName;

type SearchProps = { icon: ToolIconName; label: string; onPress: () => void; shortcut: string };

type ToolLook = {
  icon: ToolIconName;
  label: string;
  look: HeaderToolLook;
  name: string;
  onPress: () => void;
};

type ToolProps = ToolLook & ToolState;

type ToolState = {
  controls?: string;
  hasWindow?: boolean;
  isExpanded?: boolean;
  isFamilyOnly?: boolean;
};
