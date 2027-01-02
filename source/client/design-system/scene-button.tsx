import type { ReactNode, Ref } from 'react';
import type { SceneShape } from '#source/client/design-system/scene-icon';
import { IconPressable } from '#source/client/design-system/button';
import { SceneIcon } from '#source/client/design-system/scene-icon';

export enum SceneButtonLook {
  LISTEN = 'listen',
  MAIN = 'main',
  PLAIN = 'plain',
}

export enum SceneIconButtonLook {
  ROUND = 'round',
  SHEET_TURN = 'sheet-turn',
  TEXT_TOOL = 'text-tool',
}

const lookClasses = {
  [SceneButtonLook.LISTEN]: 'listen-button scene-button',
  [SceneButtonLook.MAIN]: 'main-action scene-button',
  [SceneButtonLook.PLAIN]: 'scene-button',
} satisfies Record<SceneButtonLook, string>;
const iconLookClasses = {
  [SceneIconButtonLook.ROUND]: 'round scene-button',
  [SceneIconButtonLook.SHEET_TURN]: 'scene-button sheet-turn',
  [SceneIconButtonLook.TEXT_TOOL]: 'scene-button text-tool',
} satisfies Record<SceneIconButtonLook, string>;

export function SceneButton(props: SceneButtonProps): ReactNode {
  return (
    <button
      className={lookClasses[props.look ?? SceneButtonLook.PLAIN]}
      data-part={props.part}
      onClick={props.onPress}
      type="button"
    >
      {props.shape == null ? (
        props.children
      ) : (
        <>
          <SceneIcon shape={props.shape} />
          <span>{props.children}</span>
        </>
      )}
    </button>
  );
}

export function SceneIconButton(props: SceneIconButtonProps): ReactNode {
  return (
    <IconPressable
      className={iconLookClasses[props.look]}
      isDisabled={props.isDisabled}
      label={props.label}
      onPress={props.onPress}
      part={props.part}
      ref={props.ref}
    >
      <SceneIcon shape={props.shape} />
    </IconPressable>
  );
}

export function SceneLink(props: SceneLinkProps): ReactNode {
  return (
    <a
      className="scene-button"
      data-part={props.part}
      href={props.address}
      rel="noopener"
      target="_blank"
    >
      {props.children}
    </a>
  );
}

type SceneButtonProps = {
  children: string;
  look?: SceneButtonLook | undefined;
  onPress: () => void;
  part: string;
  shape?: SceneShape | undefined;
};

type SceneIconButtonProps = {
  isDisabled?: boolean | undefined;
  label: string;
  look: SceneIconButtonLook;
  onPress: () => void;
  part?: string | undefined;
  ref?: Ref<HTMLButtonElement>;
  shape: SceneShape;
};

type SceneLinkProps = { address: string; children: string; part: string };
