import type { ReactNode } from 'react';
import { AnimatePresence } from 'motion/react';
import { li as MovingItem } from 'motion/react-m';
import { useRef } from 'react';
import { IconButton, Pressable } from '#source/client/design-system/button';
import { smoothEasing } from '#source/client/design-system/easing';
import { ClipIcon, RemoveIcon } from '#source/client/design-system/icon';
import { Words, WordsTag } from '#source/client/design-system/typography';
import '#source/client/design-system/attachments.css';
import { useMotionReduced } from '#source/client/design-system/use-screen';

const arriving = { duration: 0.26, ease: smoothEasing } as const;
const folding = { duration: 0.2, ease: 'easeIn' } as const;
const still = { duration: 0 } as const;

export function AttachmentField(props: AttachmentFieldProps): ReactNode {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="attachments">
      <input
        accept={props.kinds}
        aria-label={props.label}
        hidden
        multiple
        onChange={({ currentTarget }) => {
          props.onChoose([...(currentTarget.files ?? [])]);
          Object.assign(currentTarget, { value: '' });
        }}
        ref={input}
        type="file"
      />
      <Pressable className="button suggestion-attach" onPress={() => input.current?.click()}>
        <ClipIcon size={17} />
        <span>{props.label}</span>
      </Pressable>
      <span className="small">{props.hint}</span>
      <ul className="attachment-list">
        <AnimatePresence initial={false}>{props.children}</AnimatePresence>
      </ul>
    </div>
  );
}

export function AttachmentRow(props: AttachmentRowProps): ReactNode {
  const isStill = useMotionReduced();
  return (
    <MovingItem
      animate={{ opacity: 1, transform: 'translateY(0rem)' }}
      className="attachment"
      exit={{ height: 0, opacity: 0, transition: isStill ? still : folding }}
      initial={isStill ? false : { opacity: 0, transform: 'translateY(-0.5rem)' }}
      transition={arriving}
    >
      <span className="thumbnail">
        {props.photoAddress == null ? (
          props.kind
        ) : (
          <img alt="" className="thumbnail-photo" src={props.photoAddress} />
        )}
      </span>
      <span className="attachment-name">
        {props.name}
        <Words className="attachment-size" tag={WordsTag.NOTE}>
          {props.detail}
        </Words>
      </span>
      <IconButton icon={RemoveIcon} label={props.removeLabel} onPress={props.onRemove} />
    </MovingItem>
  );
}

type AttachmentFieldProps = {
  children: ReactNode;
  hint: string;
  kinds: string;
  label: string;
  onChoose: (files: ReadonlyArray<File>) => void;
};

type AttachmentRowProps = {
  detail: string;
  kind: string;
  name: string;
  onRemove: () => void;
  photoAddress: string | null;
  removeLabel: string;
};
