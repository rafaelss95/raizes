import type { ReactNode } from 'react';
import type { NoteBadgeProps } from '#source/client/design-system/note-badge';
import { NoteBadge } from '#source/client/design-system/note-badge';
import '#source/client/design-system/media-card.css';

export enum MediaFrame {
  LINE = 'line',
  NONE = 'none',
}

export enum MediaState {
  LOCKED = 'locked',
  OPEN = 'open',
  RESERVED = 'reserved',
}

const LOCK_PATH =
  'M7.500 10.500V7.500a4.500 4.500 0 0 1 9 0v3M7.700 10.500h8.600a2.200 2.200 0 0 1 2.200 2.200v5.100a2.200 2.200 0 0 1-2.200 2.200h-8.600a2.200 2.200 0 0 1-2.200-2.200v-5.100a2.200 2.200 0 0 1 2.200-2.200zM12 14.300v2';

export function MediaCard(props: MediaCardProps): ReactNode {
  return (
    <button
      className="document-card"
      data-frame={props.frame ?? MediaFrame.LINE}
      data-part={props.part}
      onClick={props.onPress}
      type="button"
    >
      <Thumbnail picture={props.thumbnail} />
      <span>
        <b className="document-name">
          {props.title}
          {props.badges?.map(({ label, tone }) => (
            <NoteBadge key={label} label={label} tone={tone} />
          ))}
        </b>
        <small className="document-note">{props.note}</small>
      </span>
    </button>
  );
}

function Thumbnail({ picture }: ThumbnailProps): ReactNode {
  switch (picture.state) {
    case MediaState.LOCKED:
      return <LockedPicture />;
    case MediaState.OPEN:
      return <Picture picture={picture} />;
    case MediaState.RESERVED:
      return (
        <Picture picture={picture}>
          <span className="reserved-seal">
            <LockDrawing label={picture.reservedLabel} />
          </span>
        </Picture>
      );
  }
}

function LockedPicture(): ReactNode {
  return (
    <span className="document-thumbnail locked-thumbnail">
      <svg
        aria-hidden="true"
        className="locked-page"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 34 120 65"
      >
        <use href="#locked-page-drawing" />
      </svg>
      <span className="locked-seal">
        <LockDrawing />
      </span>
    </span>
  );
}

function Picture({ children, picture }: PictureProps): ReactNode {
  return (
    <span className="document-thumbnail" data-picture="loading">
      <svg aria-hidden="true" className="thumbnail-leaf" viewBox="0 -6 16 12">
        <use className="picture-shape" href="#leaf-shape" />
      </svg>
      <svg aria-hidden="true" className="missing-picture" viewBox="0 0 24 24">
        <use className="picture-shape" href="#missing-picture-shape" />
      </svg>
      <img
        alt=""
        className="thumbnail-picture"
        height={picture.height}
        loading="lazy"
        src={picture.address}
        width={96}
      />
      {children}
    </span>
  );
}

function LockDrawing({ label }: LockDrawingProps): ReactNode {
  return (
    <svg
      aria-hidden={label == null}
      aria-label={label}
      className="lock-drawing"
      viewBox="0 0 24 24"
    >
      <path d={LOCK_PATH} />
    </svg>
  );
}

type LockDrawingProps = { label?: string | undefined };

type MediaCardProps = {
  badges?: ReadonlyArray<NoteBadgeProps> | undefined;
  frame?: MediaFrame | undefined;
  note: string;
  onPress: () => void;
  part?: string | undefined;
  thumbnail: MediaPicture;
  title: string;
};

type MediaPicture = { address: string; height: number; reservedLabel: string; state: MediaState };

type PictureProps = { children?: ReactNode; picture: MediaPicture };

type ThumbnailProps = { picture: MediaPicture };
