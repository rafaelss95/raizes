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

export function BackIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.back}
      size={props.size ?? BACK_SIZE_IN_PIXELS}
      weight={props.weight}
    />
  );
}

export function CalendarIcon(props: IconProps): ReactNode {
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

export function CrossIcon(): ReactNode {
  return (
    <svg
      aria-hidden="true"
      className="cross-icon"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.3"
      viewBox="0 0 8 12"
    >
      <path d="M4 .7v10.6M1 4h6" />
    </svg>
  );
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

export function LockIcon(props: IconProps): ReactNode {
  return (
    <IconPath
      path={iconPaths.lock}
      size={props.size ?? LOCK_SIZE_IN_PIXELS}
      weight={props.weight}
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
