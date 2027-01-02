import type { ReactNode } from 'react';
import { memo } from 'react';
import type { UnionLook, UnionMark } from '#source/client/tree/couples';
import type { KinLineLook } from '#source/client/tree/kin-lines';
import type { Nearness } from '#source/client/tree/scene-part';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { CoupleMark, CoupleSign } from '#source/client/design-system/tree/tree-buttons';
import {
  CoupleLine,
  KinLine,
  StraightCoupleLine,
} from '#source/client/design-system/tree/tree-drawing';
import { isGuest, personOf } from '#source/client/family/family-store';
import { kinLineOf } from '#source/client/family/kin-couples';
import { nameWithSurname } from '#source/client/family/names';
import { UnionKind } from '#source/client/family/union-kind';
import { unionLevel } from '#source/client/family/union-level';
import { inRem } from '#source/client/page/text-scale';
import { kinCoupleTexts } from '#source/client/texts/kin-couple-texts';
import { treeCopy } from '#source/client/texts/tree-texts';
import { radiusOf } from '#source/client/tree/avatar-radius';
import { avatarCenterY, signCenterY } from '#source/client/tree/canopy-measures';
import { isAway } from '#source/client/tree/scene-part';
import { lineInks } from '#source/client/tree/tree-ink';

const KIN_LINE_DISTANCE_IN_PIXELS = 2.5;
const marks = {
  [UnionKind.MARRIED]: CoupleMark.RINGS,
  [UnionKind.SEPARATED]: CoupleMark.RINGS,
  [UnionKind.UNMARRIED]: CoupleMark.DASH,
} satisfies Record<UnionKind, CoupleMark>;
const signWords = {
  [UnionKind.MARRIED]: null,
  [UnionKind.SEPARATED]: treeCopy.separatedSign,
  [UnionKind.UNMARRIED]: null,
} satisfies Record<UnionKind, string | null>;
export const DirectUnionLine = memo(DirectLineOfUnion);
export const KinLinePaths = memo(PathsOfKinLine);
export const UnionLine = memo(LineOfUnion);
export const UnionSign = memo(SignOfUnion);

function coupleName({ firstId, kind, secondId }: UnionMark): string {
  const isHidden = isGuest() && [firstId, secondId].some((id) => personOf(id).isDeceased !== true);
  const nameOfCouple = isHidden ? treeCopy.unionForGuest : treeCopy.unionLabels[kind];
  return nameOfCouple(nameWithSurname(firstId), nameWithSurname(secondId));
}

function DirectLineOfUnion({ look, nearness }: UnionLineProps): ReactNode {
  const { first, second } = look.couple;
  return (
    <StraightCoupleLine
      ink={lineInks.line}
      isAway={isAway(nearness)}
      link={linkOf(look.union)}
      path={`M ${first.x + radiusOf(first)} ${avatarCenterY(first)} H ${second.x - radiusOf(second)}`}
      treeLevel={Math.abs(first.level)}
    />
  );
}

function LineOfUnion({ look, nearness }: UnionLineProps): ReactNode {
  const { first, second } = look.couple;
  return (
    <CoupleLine
      isAway={isAway(nearness)}
      level={look.level ?? undefined}
      link={linkOf(look.union)}
      path={`M ${first.x + first.width / 2} ${signCenterY(first)} H ${second.x - second.width / 2}`}
      treeLevel={Math.abs(first.level)}
    />
  );
}

function linkOf({ firstId, secondId }: LinkedCouple): string {
  return `${firstId}${VALUE_SEPARATOR}${secondId}`;
}

function PathsOfKinLine({ look }: KinLinePathsProps): ReactNode {
  const { kinLine, left, level, right, union, y } = look;
  const upper = y - KIN_LINE_DISTANCE_IN_PIXELS;
  const lower = y + KIN_LINE_DISTANCE_IN_PIXELS;
  return (
    <KinLine
      gap={`M ${left} ${y} H ${right}`}
      kin={kinLine}
      link={linkOf(union)}
      path={`M ${left} ${upper} H ${right} M ${left} ${lower} H ${right}`}
      treeLevel={level}
    />
  );
}

function SignOfUnion({ mark, nearness }: UnionSignProps): ReactNode {
  const { firstId, isBetweenCards, isMini, key, kind, level, secondId, x, y } = mark;
  const kinLine = kinLineOf(firstId, secondId);
  return (
    <CoupleSign
      isAway={isAway(nearness)}
      isBetweenCards={isBetweenCards}
      isMini={isMini}
      kin={kinLine}
      kind={kind}
      label={`${coupleName(mark)}${kinCoupleTexts.signNotes[kinLine]}`}
      left={inRem(x)}
      level={unionLevel(firstId, secondId) ?? undefined}
      link={linkOf(mark)}
      mark={marks[kind]}
      name={key}
      top={inRem(y)}
      treeLevel={level}
      word={signWords[kind]}
    />
  );
}

type KinLinePathsProps = { look: KinLineLook };

type LinkedCouple = { firstId: string; secondId: string };

type UnionLineProps = { look: UnionLook; nearness: Nearness };

type UnionSignProps = { mark: UnionMark; nearness: Nearness };
