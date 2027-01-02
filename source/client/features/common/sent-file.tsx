import type { ReactNode } from 'react';
import type { SentFile } from '#source/client/suggestions/suggestions-client';
import { AttachedFile, ClipText } from '#source/client/design-system/message';
import { fileSizeText, isImageKind } from '#source/client/forms/attachment-rules';
import { openFileText } from '#source/client/texts/suggestions-texts';
import { ATTACHMENTS_PATH } from '#source/infrastructure/wire-format';

export function FileLink({ file }: FileProps): ReactNode {
  const { id, kind, name } = file;
  const address = `${ATTACHMENTS_PATH}/${encodeURIComponent(id)}`;
  return (
    <AttachedFile
      address={address}
      label={openFileText(name)}
      name={name}
      picture={isImageKind(kind) ? address : null}
    >
      <FileName file={file} />
    </AttachedFile>
  );
}

export function FileName({ file: { byteCount, name } }: FileProps): ReactNode {
  return <ClipText>{byteCount === 0 ? name : `${name}, ${fileSizeText(byteCount)}`}</ClipText>;
}

type FileProps = { file: SentFile };
