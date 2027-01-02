import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { PresenceLook } from '#source/client/design-system/settings-list';
import '#source/client/design-system/settings.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const SettingsFacts = { Item, Root };

function Item(props: SettingsFactProps): ReactNode {
  return (
    <div className="settings-fact">
      <dt className="settings-fact-name">{props.name}</dt>
      <dd className="settings-fact-value">
        {props.isOnline === true ? (
          <span className="settings-presence" data-online="true">
            {props.lines}
          </span>
        ) : (
          props.lines.map((line, index) => (
            <Fragment key={line}>
              {index === 0 ? null : <br />}
              {line}
            </Fragment>
          ))
        )}
      </dd>
    </div>
  );
}

function Root(props: SettingsFactsProps): ReactNode {
  return <dl className="settings-facts">{props.children}</dl>;
}

export function SettingsNote(props: SettingsNoteProps): ReactNode {
  return (
    <Words className="settings-note" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

export function SettingsPeople(props: SettingsPeopleProps): ReactNode {
  return (
    <div className="settings-people">
      <Words tag={WordsTag.NAME}>{props.title}</Words>
      <span className="settings-detail">{props.names}</span>
    </div>
  );
}

export function SettingsSummary(props: SettingsSummaryProps): ReactNode {
  return (
    <div className="settings-summary">
      <p className="settings-presence" data-online={props.presence.isOnline}>
        {props.presence.text}
      </p>
      <SettingsNote>{props.note}</SettingsNote>
    </div>
  );
}

type SettingsFactProps = {
  isOnline?: boolean | undefined;
  lines: ReadonlyArray<string>;
  name: string;
};

type SettingsFactsProps = { children: ReactNode };

type SettingsNoteProps = { children: ReactNode };

type SettingsPeopleProps = { names: string; title: string };

type SettingsSummaryProps = { note: string; presence: PresenceLook };
