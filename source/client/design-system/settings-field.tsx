import type { ReactNode } from 'react';
import { useEffect, useId, useRef } from 'react';
import type { SelectOption, SelectSearch } from '#source/client/design-system/select-types';
import { Select } from '#source/client/design-system/select';
import { SettingsAbout } from '#source/client/design-system/settings-list';
import '#source/client/design-system/settings.css';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function SettingsEmail(props: SettingsEmailProps): ReactNode {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const { isRefused } = props;
  useEffect(() => {
    if (isRefused) {
      input.current?.focus();
    }
  }, [isRefused]);
  return (
    <div className="settings-field">
      <label className="settings-label" htmlFor={id}>
        {props.label}
      </label>
      <input
        aria-describedby={props.hintId}
        aria-invalid={isRefused}
        autoCapitalize="none"
        autoComplete="off"
        className="settings-input"
        id={id}
        inputMode="email"
        maxLength={254}
        name="email"
        onChange={({ currentTarget }) => props.onChange(currentTarget.value)}
        placeholder={props.placeholder}
        ref={input}
        spellCheck={false}
        type="text"
        value={props.value}
      />
    </div>
  );
}

export function SettingsForm({ children, id, onSubmit }: SettingsFormProps): ReactNode {
  return (
    <form
      className="settings-form"
      id={id}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      {children}
    </form>
  );
}

export function SettingsGroup(props: SettingsGroupProps): ReactNode {
  const labelId = useId();
  return (
    <fieldset aria-labelledby={labelId} className="settings-field settings-group">
      <span className="settings-label" id={labelId}>
        {props.label}
      </span>
      {props.children}
    </fieldset>
  );
}

export function SettingsHint(props: SettingsHintProps): ReactNode {
  return (
    <Words className="settings-note" id={props.id} tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

export function SettingsSelect(props: SettingsSelectProps): ReactNode {
  const id = useId();
  const labelId = useId();
  return (
    <div className="settings-field">
      <span className="settings-label" id={labelId}>
        {props.label}
      </span>
      <div className="settings-select">
        <Select
          id={id}
          labelId={labelId}
          onChange={props.onChange}
          options={props.options}
          search={props.search}
          value={props.value}
        />
      </div>
    </div>
  );
}

export function SettingsSwitch(props: SettingsSwitchProps): ReactNode {
  return (
    <label className="settings-switch" data-nested={props.isNested === true ? '' : undefined}>
      <SettingsAbout subtitle={props.hint} title={props.label} />
      <input
        aria-checked={props.isOn}
        checked={props.isOn}
        className="switch"
        onChange={({ currentTarget }) => props.onChange(currentTarget.checked)}
        role="switch"
        type="checkbox"
      />
    </label>
  );
}

export function SettingsSwitches(props: SettingsSwitchesProps): ReactNode {
  return <div className="settings-switches">{props.children}</div>;
}

type SettingsEmailProps = {
  hintId: string;
  isRefused: boolean;
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
};

type SettingsFormProps = { children: ReactNode; id: string; onSubmit: () => void };

type SettingsGroupProps = { children: ReactNode; label: string };

type SettingsHintProps = { children: ReactNode; id: string };

type SettingsSelectProps = {
  label: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<SelectOption>;
  search?: SelectSearch | undefined;
  value: string;
};

type SettingsSwitchProps = {
  hint?: string | undefined;
  isNested?: boolean | undefined;
  isOn: boolean;
  label: string;
  onChange: (isOn: boolean) => void;
};

type SettingsSwitchesProps = { children: ReactNode };
