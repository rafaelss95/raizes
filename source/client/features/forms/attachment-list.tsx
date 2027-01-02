import type { ReactNode } from 'react';
import { useStore } from '#source/client/app/use-store';
import { AttachmentField, AttachmentRow } from '#source/client/design-system/attachments';
import { HiddenField } from '#source/client/design-system/form';
import { fileSizeText, isImageKind } from '#source/client/forms/attachment-rules';
import { addFiles, attachmentStore, removeAttachment } from '#source/client/forms/attachments';
import { attachmentCopy } from '#source/client/texts/forms-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import {
  MAXIMUM_ATTACHMENT_COUNT,
  MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
} from '#source/infrastructure/attachment-limits';

const FILES_FIELD = 'files';
const FILE_KINDS = 'image/*,application/pdf';
const ATTACH_HINT = pageCopy.attachHint({
  maximumFileCount: MAXIMUM_ATTACHMENT_COUNT,
  maximumMegabyteCount: MAXIMUM_ATTACHMENT_MEGABYTE_COUNT,
});

export function AttachmentList({ onProblem }: AttachmentListProps): ReactNode {
  const attachments = useStore(attachmentStore);
  return (
    <>
      <AttachmentField
        hint={ATTACH_HINT}
        kinds={FILE_KINDS}
        label={pageCopy.attach}
        onChoose={(files) => onProblem(addFiles(files))}
      >
        {attachments.map(({ file, id, photoAddress }) => (
          <AttachmentRow
            detail={`${kindText(file)}, ${fileSizeText(file.size)}`}
            key={id}
            kind={kindText(file)}
            name={file.name}
            onRemove={() => {
              removeAttachment(id);
              onProblem(null);
            }}
            photoAddress={photoAddress}
            removeLabel={attachmentCopy.remove}
          />
        ))}
      </AttachmentField>
      <HiddenField name={FILES_FIELD} value={attachments.map(({ id }) => id).join(' ')} />
    </>
  );
}

function kindText({ type }: File): string {
  return isImageKind(type) ? attachmentCopy.photo : attachmentCopy.document;
}

type AttachmentListProps = { onProblem: (problem: string | null) => void };
