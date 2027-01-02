import type { ReactNode } from 'react';
import { useLayoutEffect } from 'react';
import type { RequestScreen } from '#source/client/questions/request-flow';
import type { RequestItem, RequestPlan } from '#source/client/questions/request-plan';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { DownloadLink } from '#source/client/design-system/download-link';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { WaitingArea } from '#source/client/design-system/loading';
import { RingRows } from '#source/client/design-system/ring-rows';
import { Section, SectionLook } from '#source/client/design-system/section';
import { MarkRow, NoteLine, SheetHeading } from '#source/client/design-system/sheet-parts';
import { WindowMessage } from '#source/client/design-system/window-message';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { openFrom } from '#source/client/questions/questions-flow';
import {
  askAgain,
  markDownloaded,
  requestStore,
  startRequest,
} from '#source/client/questions/request-flow';
import { isReadSince } from '#source/client/questions/request-plan';
import { questionsTexts } from '#source/client/texts/questions-texts';
import {
  laterText,
  reasonText,
  requestTexts,
  waitingSinceText,
} from '#source/client/texts/request-texts';

export function RequestFoot({ plan, request }: RequestFootProps): ReactNode {
  const { file, fileFailure } = request;
  if (fileFailure != null) {
    return <RetryRequest text={fileFailure} />;
  }
  return file == null ? (
    <Button isDisabled look={ButtonLook.PRIMARY}>
      {requestTexts.building}
    </Button>
  ) : (
    <DownloadLink
      address={file.address}
      name={file.name}
      onPress={() => {
        markDownloaded(plan).catch(ignoreFailure);
      }}
    >
      {requestTexts.download}
    </DownloadLink>
  );
}

export function RequestView(): ReactNode {
  useLayoutEffect(startRequest, []);
  const { failure, plan } = useStore(requestStore);
  if (failure != null) {
    return <RetryRequest text={failure} />;
  } else if (plan == null) {
    return <WaitingArea text={questionsTexts.loading} />;
  }
  return (
    <>
      <SheetHeading title={requestTexts.title} />
      <MarkRow>
        <AdminBadge isOwnerOnly />
      </MarkRow>
      <NextQuestions plan={plan} />
      <WaitingQuestions waiting={plan.waiting} />
    </>
  );
}

function NextQuestions({ plan: { laterCount, next } }: NextQuestionsProps): ReactNode {
  return next.length === 0 ? (
    <EmptyState
      hint={requestTexts.emptyHint}
      picture={EmptyPicture.CHECK}
      title={requestTexts.empty}
    />
  ) : (
    <>
      <NoteLine>{requestTexts.hint}</NoteLine>
      <Section count={next.length} look={SectionLook.PINNED} title={requestTexts.next}>
        <RingRows.Ordered>
          {next.map(({ clues, question, reason }, index) => (
            <RingRows.Item
              color="var(--accent)"
              details={[reasonText(reason, clues.length > 0)]}
              key={question.id}
              letters={String(index + 1)}
              onPress={() => openFrom(question.id)}
              title={question.title}
            />
          ))}
        </RingRows.Ordered>
        {laterCount === 0 ? null : <NoteLine>{laterText(laterCount)}</NoteLine>}
      </Section>
    </>
  );
}

function RetryRequest({ text }: RetryRequestProps): ReactNode {
  return (
    <WindowMessage retry={{ label: questionsTexts.retry, onPress: startRequest }} text={text} />
  );
}

function WaitingQuestions({ waiting }: WaitingQuestionsProps): ReactNode {
  return waiting.length === 0 ? null : (
    <Section count={waiting.length} look={SectionLook.PINNED} title={requestTexts.waiting}>
      <RingRows.Root>
        {waiting.map((item) => (
          <RingRows.Waiting
            detail={waitingSinceText(item.waitingSince ?? '', isReadSince(item))}
            key={item.question.id}
            title={item.question.title}
          >
            <Button
              onPress={() => {
                askAgain(item.question.id).catch(ignoreFailure);
              }}
            >
              {requestTexts.askAgain}
            </Button>
          </RingRows.Waiting>
        ))}
      </RingRows.Root>
    </Section>
  );
}

type NextQuestionsProps = { plan: RequestPlan };

type RequestFootProps = { plan: RequestPlan; request: RequestScreen };

type RetryRequestProps = { text: string };

type WaitingQuestionsProps = { waiting: ReadonlyArray<RequestItem> };
