import type { ReactNode } from 'react';
import { iconPaths } from '#source/client/design-system/icon-paths';
import { screenIconPaths } from '#source/client/design-system/screen-icon-paths';

const USUAL_SIZE_IN_PIXELS = 18;
const USUAL_WEIGHT = 2;
const PENCIL_WEIGHT = 1.8;
const CLIP_SIZE_IN_PIXELS = 15;
const BACK_SIZE_IN_PIXELS = 20;
const LOCK_SIZE_IN_PIXELS = 13;
const HOURGLASS_SIZE_IN_PIXELS = 22;
const PEOPLE_SIZE_IN_PIXELS = 22;
const REMOVE_SIZE_IN_PIXELS = 16;
const SEARCH_SIZE_IN_PIXELS = 19;
const THEME_SIZE_IN_PIXELS = 24;
const THEME_WEIGHT = 1.7;

export function BackIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.back}
      size={props.size ?? BACK_SIZE_IN_PIXELS}
      weight={props.weight}
    />
  );
}

export function BellIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.bell} size={props.size} weight={props.weight} />;
}

export function BulbIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.bulb} size={props.size} weight={props.weight} />;
}

export function CalendarIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.calendar} size={props.size} weight={props.weight} />;
}

export function CheckIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.check} size={props.size} weight={props.weight} />;
}

export function CalendarPageIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.calendarPage} size={props.size} weight={props.weight} />;
}

export function ClipIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.clip}
      size={props.size ?? CLIP_SIZE_IN_PIXELS}
      weight={props.weight ?? PENCIL_WEIGHT}
    />
  );
}

export function CloseIcon(props: IconProps): ReactNode {
  return <IconPath path={iconPaths.close} size={props.size} weight={props.weight} />;
}

export function CopyIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={screenIconPaths.copy}
      size={props.size}
      weight={props.weight ?? PENCIL_WEIGHT}
    />
  );
}

export function DeviceIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.device}
      size={props.size ?? THEME_SIZE_IN_PIXELS}
      weight={props.weight ?? THEME_WEIGHT}
    />
  );
}

export function DocumentIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.document} size={props.size} weight={props.weight} />;
}

export function EyeIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.eye} size={props.size} weight={props.weight} />;
}

export function DownIcon(props: IconProps): ReactNode {
  return <IconPath path={iconPaths.down} size={props.size} weight={props.weight} />;
}

export function ForwardIcon(props: IconProps): ReactNode {
  return <IconPath path={iconPaths.forward} size={props.size} weight={props.weight} />;
}

export function HourglassIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={screenIconPaths.hourglass}
      size={props.size ?? HOURGLASS_SIZE_IN_PIXELS}
      weight={props.weight ?? PENCIL_WEIGHT}
    />
  );
}

export function LevelsIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.levels} size={props.size} weight={props.weight} />;
}

export function LockIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.lock}
      size={props.size ?? LOCK_SIZE_IN_PIXELS}
      weight={props.weight}
    />
  );
}

export function MoonIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.moon}
      size={props.size ?? THEME_SIZE_IN_PIXELS}
      weight={props.weight ?? THEME_WEIGHT}
    />
  );
}

export function PadlockIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.padlock} size={props.size} weight={props.weight} />;
}

export function PeopleIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.people}
      size={props.size ?? PEOPLE_SIZE_IN_PIXELS}
      weight={props.weight ?? PENCIL_WEIGHT}
    />
  );
}

export function PencilIcon(props: IconProps): ReactNode {
  return (
    <IconPath path={iconPaths.pencil} size={props.size} weight={props.weight ?? PENCIL_WEIGHT} />
  );
}

export function PersonIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.person} size={props.size} weight={props.weight} />;
}

export function UnreadIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      filledPath={screenIconPaths.unreadDot}
      path={screenIconPaths.unreadRing}
      size={props.size}
      weight={props.weight}
    />
  );
}

export function RemoveIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={screenIconPaths.remove}
      size={props.size ?? REMOVE_SIZE_IN_PIXELS}
      weight={props.weight ?? PENCIL_WEIGHT}
    />
  );
}

export function SearchIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.search}
      size={props.size ?? SEARCH_SIZE_IN_PIXELS}
      weight={props.weight ?? PENCIL_WEIGHT}
    />
  );
}

export function SunIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.sun}
      size={props.size ?? THEME_SIZE_IN_PIXELS}
      weight={props.weight ?? THEME_WEIGHT}
    />
  );
}

export function WarningIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.warning} size={props.size} weight={props.weight} />;
}

export function WritingIcon(props: IconProps): ReactNode {
  return <IconPath path={screenIconPaths.writing} size={props.size} weight={props.weight} />;
}

export function UpIcon(props: IconProps): ReactNode {
  return <IconPath path={iconPaths.up} size={props.size} weight={props.weight} />;
}

function IconPath(props: IconPathProps): ReactNode {
  const size = props.size ?? USUAL_SIZE_IN_PIXELS;
  return (
    <svg
      aria-hidden="true"
      className="drawn-icon"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={props.weight ?? USUAL_WEIGHT}
      viewBox="0 0 24 24"
      width={size}
    >
      <path d={props.path} />
      {props.filledPath == null ? null : <path d={props.filledPath} fill="currentColor" />}
    </svg>
  );
}
export type IconComponent = (props: IconProps) => ReactNode;
type IconPathProps = {
  filledPath?: string;
  path: string;
  size: number | undefined;
  weight: number | undefined;
};
export type IconProps = { size?: number | undefined; weight?: number | undefined };
