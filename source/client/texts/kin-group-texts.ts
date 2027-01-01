import type { KinGroup } from '#source/client/family/kin-groups';
import { KinKind } from '#source/client/family/kin-groups';
import {
  ancestorWords,
  auntWords,
  descendantWords,
  nephewWords,
} from '#source/client/texts/generation-words';
import { capitalized } from '#source/client/texts/joined-text';
import { kinshipCopy } from '#source/client/texts/kinship-texts';
import { kinshipTitle } from '#source/client/texts/kinship-words';

const groupTexts = {
  [KinKind.ANCESTOR]: ({ level }: KinGroup): string => kinshipTitle(ancestorWords(level).plural),
  [KinKind.AUNT]: ({ level }: KinGroup): string => kinshipTitle(auntWords(level).plural),
  [KinKind.COUSIN]: (): string => 'Primos',
  [KinKind.DESCENDANT]: ({ level }: KinGroup): string =>
    kinshipTitle(descendantWords(level).plural),
  [KinKind.MARRIAGE]: (): string => 'Por casamento',
  [KinKind.NEPHEW]: ({ level }: KinGroup): string => kinshipTitle(nephewWords(level).plural),
  [KinKind.PARTNER]: (): string => 'Cônjuge',
  [KinKind.SELF]: (_group: KinGroup, isViewer: boolean): string =>
    capitalized(isViewer ? kinshipCopy.viewer : kinshipCopy.root),
  [KinKind.SIBLING]: (): string => 'Irmãos',
} satisfies Record<KinKind, (group: KinGroup, isViewer: boolean) => string>;

export function kinGroupText(group: KinGroup, isViewer: boolean): string {
  return groupTexts[group.kind](group, isViewer);
}
