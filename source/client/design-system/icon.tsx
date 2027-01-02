import type { ReactNode } from 'react';
import { iconPaths } from '#source/client/design-system/icon-paths';

const USUAL_SIZE_IN_PIXELS = 18;
const USUAL_WEIGHT = 2;
const PENCIL_WEIGHT = 1.8;
const CLIP_SIZE_IN_PIXELS = 15;
const BACK_SIZE_IN_PIXELS = 20;
const LOCK_SIZE_IN_PIXELS = 13;
const PEOPLE_SIZE_IN_PIXELS = 22;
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

export function DeviceIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.device}
      size={props.size ?? THEME_SIZE_IN_PIXELS}
      weight={props.weight ?? THEME_WEIGHT}
    />
  );
}

export function ForwardIcon(props: IconProps): ReactNode {
  return <IconPath path={iconPaths.forward} size={props.size} weight={props.weight} />;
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

function IconPath(props: IconPathProps): ReactNode {
  const size = props.size ?? USUAL_SIZE_IN_PIXELS;
  return (
    <svg
      aria-hidden="true"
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
    </svg>
  );
}

export type IconComponent = (props: IconProps) => ReactNode;

type IconPathProps = { path: string; size: number | undefined; weight: number | undefined };

export type IconProps = { size?: number | undefined; weight?: number | undefined };
