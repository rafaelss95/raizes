import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { screenIconPaths } from '#source/client/design-system/screen-icon-paths';
import '#source/client/design-system/media-card.css';

export enum BadgeTone {
  PLAIN = 'plain',
  WARNING = 'warning',
}

export enum MediaState {
  LOCKED = 'locked',
  OPEN = 'open',
  RESERVED = 'reserved',
}

const badgeClasses = {
  [BadgeTone.PLAIN]: 'badge',
  [BadgeTone.WARNING]: 'badge warning',
} satisfies Record<BadgeTone, string>;

export function MediaCard(props: MediaCardProps): ReactNode {
  return (
    <button className="document-card" data-part={props.part} onClick={props.onPress} type="button">
      <Thumbnail picture={props.thumbnail} />
      <span>
        <b className="document-name">
          {props.title}
          {props.badges?.map(({ label, tone }) => (
            <Fragment key={label}>
              {' '}
              <span className="badge-slot">
                <span className={badgeClasses[tone]}>{label}</span>
              </span>
            </Fragment>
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
      <path d={screenIconPaths.padlock} />
    </svg>
  );
}

type LockDrawingProps = { label?: string | undefined };

export type MediaBadge = { label: string; tone: BadgeTone };

type MediaCardProps = {
  badges?: ReadonlyArray<MediaBadge> | undefined;
  note: string;
  onPress: () => void;
  part?: string | undefined;
  thumbnail: MediaPicture;
  title: string;
};

type MediaPicture = { address: string; height: number; reservedLabel: string; state: MediaState };

type PictureProps = { children?: ReactNode; picture: MediaPicture };

type ThumbnailProps = { picture: MediaPicture };
