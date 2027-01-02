import type { ReactNode } from 'react';
import type { KinshipPath } from '#source/client/kinship-window/kinship-path';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { Answer, AnswerPart } from '#source/client/design-system/answer';
import { Button } from '#source/client/design-system/button';
import { Measured } from '#source/client/design-system/measured';
import { PathDrawing, PathLineLook } from '#source/client/design-system/path-drawing';
import { pathBetween } from '#source/client/family/kinship-path';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { useLinkActions } from '#source/client/features/common/link-actions';
import { KinNoteBox } from '#source/client/features/kinship/kin-note-box';
import { PairProofSections } from '#source/client/features/kinship/pair-proof-sections';
import { kinNote } from '#source/client/kinship-window/kin-note';
import { kinshipPath, pathLinks } from '#source/client/kinship-window/kinship-path';
import {
  copiedKinship,
  cousinExplanation,
  kinshipSentence,
} from '#source/client/kinship-window/kinship-sentence';
import { FigurePlace, pathFigures } from '#source/client/kinship-window/path-figures';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';

export function KinshipResult({ firstId, secondId }: KinshipResultProps): ReactNode {
  return (
    <Measured>
      {(width) => {
        const path = kinshipPath(pathBetween(firstId, secondId), width);
        return (
          <Answer.Root key={width}>
            <Answer.Text part={AnswerPart.SENTENCE}>
              {`${kinshipSentence(firstId, secondId)}.`}
            </Answer.Text>
            <Explanation firstId={firstId} secondId={secondId} />
            <PathTitle path={path} />
            <PathOfPeople path={path} />
            <PairProofSections firstId={firstId} path={path} secondId={secondId} />
            <Button
              onPress={() => {
                copyKinship(firstId, secondId).catch(ignoreFailure);
              }}
            >
              {kinshipWindowCopy.copyText}
            </Button>
          </Answer.Root>
        );
      }}
    </Measured>
  );
}

function Explanation({ firstId, secondId }: KinshipResultProps): ReactNode {
  const note = kinNote(firstId, secondId);
  return note == null ? (
    <Answer.Text part={AnswerPart.ASIDE}>
      {`${cousinExplanation(firstId, secondId) ?? kinshipSentence(secondId, firstId)}.`}
    </Answer.Text>
  ) : (
    <Answer.Block>
      <KinNoteBox note={note} />
    </Answer.Block>
  );
}

function PathOfPeople({ path }: PathProps): ReactNode {
  const { openPerson } = useLinkActions();
  const figures = pathFigures(path).map((figure) => ({
    isEnd: figure.place === FigurePlace.ENDPOINT,
    key: `${String(figure.step)} ${figure.id}`,
    left: figure.left,
    menuPersonId: figure.id,
    name: figure.name,
    note: figure.kinship,
    onPress: (): void => openPerson(figure.id),
    picture: <FamilyMonogram personId={figure.id} />,
    step: figure.step,
    title: figure.fullName,
    top: figure.top,
    width: figure.width,
  }));
  const lines = path.strokes.map(({ isReversed, isWeak, line, step }) => ({
    look: lineLook(isWeak, isReversed),
    shape: line,
    step,
  }));
  return <PathDrawing figures={figures} height={path.height} lines={lines} width={path.width} />;
}

function PathTitle({ path: { points } }: PathProps): ReactNode {
  return pathLinks(points.map(({ step }) => step)).length > 1 ? (
    <Answer.Title>{kinshipWindowCopy.pathTitle}</Answer.Title>
  ) : null;
}

async function copyKinship(firstId: string, secondId: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(copiedKinship(firstId, secondId));
    pageAction('showNotice')(kinshipWindowCopy.copied);
  } catch {
    pageAction('showNotice')(kinshipWindowCopy.copyFailure);
  }
}

function lineLook(isWeak: boolean, isReversed: boolean): PathLineLook {
  if (isWeak) {
    return PathLineLook.DASHED;
  }
  return isReversed ? PathLineLook.REVERSED : PathLineLook.SOLID;
}

type KinshipResultProps = { firstId: string; secondId: string };

type PathProps = { path: KinshipPath };
