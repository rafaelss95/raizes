import type { ReactNode, RefObject } from 'react';
import { useEffect, useRef } from 'react';
import { ForwardIcon, PadlockIcon } from '#source/client/design-system/icon';
import '#source/client/design-system/settings.css';
import '#source/client/design-system/spoken-text.css';

export enum TagLook {
  ACCENT = 'accent',
  COUNT = 'count',
  NAME = 'name',
}

export const SettingsList = { Change, Fixed, Link, Links, Root, Row };

function Change(props: SettingsChangeProps): ReactNode {
  return (
    <li className="settings-change settings-item">
      <span className="settings-name">{props.title}</span>
      <span>{props.text}</span>
      <span className="settings-detail">{props.moment}</span>
    </li>
  );
}

function Fixed(props: SettingsFixedProps): ReactNode {
  return (
    <li className="settings-fixed settings-item">
      <SettingsAbout subtitle={props.text} title={props.title} />
      {props.tag == null ? null : <Tag tag={props.tag} />}
      <span className="settings-lock">
        <PadlockIcon />
      </span>
    </li>
  );
}

function Link(props: SettingsLinkProps): ReactNode {
  const button = useTakenFocus(props.shouldTakeFocus);
  return (
    <button className="settings-link" onClick={() => props.onOpen()} ref={button} type="button">
      {props.children}
      <Chevron />
    </button>
  );
}

function Links(props: SettingsLinksProps): ReactNode {
  return <div className="settings-links">{props.children}</div>;
}

function Root(props: SettingsListProps): ReactNode {
  return (
    <ul aria-label={props.label} className="settings-list">
      {props.children}
    </ul>
  );
}

function Row(props: SettingsRowProps): ReactNode {
  const button = useTakenFocus(props.shouldTakeFocus);
  return (
    <li className="settings-item">
      <button className="settings-row" onClick={() => props.onOpen()} ref={button} type="button">
        <SettingsAbout
          details={props.details}
          presence={props.presence}
          subtitle={props.subtitle}
          title={props.title}
        />
        <Tag tag={props.tag} />
        <Chevron />
      </button>
    </li>
  );
}

function Presence({ presence }: PresenceProps): ReactNode {
  return (
    <span className="settings-presence" data-online={presence.isOnline}>
      {presence.text}
    </span>
  );
}

export function SettingsAbout(props: SettingsAboutProps): ReactNode {
  return (
    <span className="settings-about">
      <span className="settings-name">{props.title}</span>
      {props.subtitle == null ? null : <span className="settings-detail">{props.subtitle}</span>}
      {props.presence == null ? null : <Presence presence={props.presence} />}
      {props.details?.map((detail) => (
        <span className="settings-detail" key={detail}>
          {detail}
        </span>
      ))}
    </span>
  );
}

function Chevron(): ReactNode {
  return (
    <span className="settings-chevron">
      <ForwardIcon />
    </span>
  );
}

function Tag({ tag }: TagProps): ReactNode {
  return (
    <span className="settings-badge" data-look={tag.look}>
      {tag.spokenText == null ? (
        tag.text
      ) : (
        <>
          <span aria-hidden="true">{tag.text}</span>
          <span className="spoken-text">{tag.spokenText}</span>
        </>
      )}
    </span>
  );
}

function useTakenFocus(shouldTakeFocus: boolean): RefObject<HTMLButtonElement | null> {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (shouldTakeFocus) {
      button.current?.focus();
    }
  }, [shouldTakeFocus]);
  return button;
}

export type PresenceLook = { isOnline: boolean; text: string };

type PresenceProps = { presence: PresenceLook };

type SettingsAboutProps = SettingsDetails & SettingsPlace;

type SettingsChangeProps = { moment: string; text: string; title: string };

type SettingsDetails = {
  details?: ReadonlyArray<string> | undefined;
  presence?: PresenceLook | undefined;
};

type SettingsFixedProps = { tag?: SettingsTag | undefined; text: string; title: string };

type SettingsLinkProps = SettingsOpening & SettingsLinksProps;

type SettingsLinksProps = { children: ReactNode };

type SettingsListName = { label?: string | undefined };

type SettingsListProps = SettingsLinksProps & SettingsListName;

type SettingsOpening = { onOpen: () => void; shouldTakeFocus: boolean };

type SettingsPlace = { subtitle?: string | undefined; title: string };

type SettingsRowProps = SettingsAboutProps & SettingsOpening & TagProps;

export type SettingsTag = { look: TagLook; spokenText?: string | undefined; text: string };

type TagProps = { tag: SettingsTag };
