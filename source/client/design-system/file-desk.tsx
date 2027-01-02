import type { ReactNode } from 'react';
import { span as MovingSpan } from 'motion/react-m';
import { useEffect, useId, useRef } from 'react';
import type { ButtonLook } from '#source/client/design-system/button';
import { Button } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';
import '#source/client/design-system/file-desk.css';

export enum FileStage {
  FAILED = 'failed',
  READY = 'ready',
  WAITING = 'waiting',
  WORKING = 'working',
}

export const FileDesk = { Card: FileCard, Cards: FileCards, Field: FileField, Root: FileRoot };

function FileAction({ file, look, onCreate, texts }: FileCardProps): ReactNode {
  switch (file.stage) {
    case FileStage.FAILED:
      return (
        <Button look={look} onPress={onCreate}>
          {texts.retry}
        </Button>
      );
    case FileStage.READY:
      return (
        <SaveLink address={file.address} name={file.name}>
          {texts.save}
        </SaveLink>
      );
    case FileStage.WAITING:
    case FileStage.WORKING:
      return (
        <Button
          isDisabled={file.stage === FileStage.WORKING || file.isEmpty === true}
          look={look}
          onPress={onCreate}
        >
          {texts.create}
        </Button>
      );
  }
}

function FileCard({ file, look, onCreate, texts }: FileCardProps): ReactNode {
  return (
    <section className="file-card" data-part="file-card" data-stage={file.stage}>
      <Words className="file-card-title" tag={WordsTag.HEADING_3}>
        {texts.title}
      </Words>
      <Words className="file-card-text" tag={WordsTag.PARAGRAPH}>
        {texts.detail}
      </Words>
      <output className="file-card-status file-card-text">{file.text}</output>
      <div aria-hidden="true" className="file-card-track">
        <FileFill file={file} />
      </div>
      <FileAction file={file} look={look} onCreate={onCreate} texts={texts} />
    </section>
  );
}

function FileCards({ children }: FileDeskProps): ReactNode {
  return <div className="file-cards">{children}</div>;
}

function FileField({ children, label }: FileFieldProps): ReactNode {
  const labelId = useId();
  return (
    <div className="file-desk-field">
      <span className="file-desk-label" id={labelId}>
        {label}
      </span>
      {children(labelId)}
    </div>
  );
}

function FileFill({ file }: FileFillProps): ReactNode {
  switch (file.stage) {
    case FileStage.FAILED:
    case FileStage.READY:
    case FileStage.WAITING:
      return null;
    case FileStage.WORKING:
      return (
        <MovingSpan
          animate={{ scaleX: file.share }}
          className="file-card-fill"
          data-part="file-card-fill"
          initial={{ scaleX: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      );
  }
}

function FileRoot({ children }: FileDeskProps): ReactNode {
  return <div className="file-desk">{children}</div>;
}

function SaveLink({ address, children, name }: SaveLinkProps): ReactNode {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => link.current?.focus({ preventScroll: true }), []);
  return (
    <a className="button primary" data-file download={name} href={address} ref={link}>
      {children}
    </a>
  );
}

type FileCardProps = {
  file: MadeFile;
  look: ButtonLook;
  onCreate: () => void;
  texts: FileCardTexts;
};

type FileCardTexts = { create: string; detail: string; retry: string; save: string; title: string };

type FileDeskProps = { children: ReactNode };

type FileFieldProps = { children: (labelId: string) => ReactNode; label: string };

type FileFillProps = { file: MadeFile };

export type MadeFile = ReadyFile | UnreadyFile | WorkingFile;

type ReadyFile = { address: string; name: string; stage: FileStage.READY; text: string };

type SaveLinkProps = { address: string; children: ReactNode; name: string };

type UnreadyFile = { isEmpty?: boolean; stage: FileStage.FAILED | FileStage.WAITING; text: string };

type WorkingFile = { share: number; stage: FileStage.WORKING; text: string };
