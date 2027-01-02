import type { ReactNode } from 'react';
import type { Godparent, Person } from '#source/client/family/family-types';
import type { GodparentGroup } from '#source/client/family/godparent-groups';
import { pageAction } from '#source/client/app/page-actions';
import { ChipButton } from '#source/client/design-system/chip-button';
import { Box } from '#source/client/design-system/layout';
import { PairRows } from '#source/client/design-system/pair-rows';
import { godparentGroups } from '#source/client/family/godparent-groups';
import { godchildrenOf, godparentName } from '#source/client/family/godparents';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { PersonChip } from '#source/client/features/common/person-chips';
import { ToldReason } from '#source/client/features/common/told-reason';
import { SheetLine } from '#source/client/features/person-sheet/sheet-line';
import { godparentRemark, godparentTexts } from '#source/client/texts/godparent-texts';

export function GodchildLine({ person }: GodparentLineProps): ReactNode {
  const godchildren = godchildrenOf(person);
  return godchildren.length === 0 ? null : (
    <SheetLine label={godparentTexts.godchildren}>
      <PairRows.Root>
        {keyed(godchildren).map(({ godparent, key }) => (
          <PairRows.Alone key={key}>
            <NamedGodparent
              godparent={godparent}
              outsider={<GlossaryText>{godparentName(godparent)}</GlossaryText>}
            />
          </PairRows.Alone>
        ))}
      </PairRows.Root>
    </SheetLine>
  );
}

export function GodparentLine({ person }: GodparentLineProps): ReactNode {
  const { godparents = [], id } = person;
  return godparents.length === 0 ? null : (
    <SheetLine label={godparentTexts.godparents}>
      <PairRows.Root>
        {godparentGroups(godparents).map((group) => (
          <GodparentRow
            group={group}
            key={group.members.map((member) => godparentName(member)).join(' ')}
            personId={id}
          />
        ))}
      </PairRows.Root>
    </SheetLine>
  );
}

function GodparentRow({ group: { isCouple, members }, personId }: GodparentRowProps): ReactNode {
  return (
    <PairRows.Row>
      {keyed(members).map(({ godparent, key }) => (
        <NamedGodparent
          godparent={godparent}
          key={key}
          outsider={<OutsiderChip name={godparentName(godparent)} personId={personId} />}
        />
      ))}
      {isCouple ? <ToldReason>{godparentTexts.couple}</ToldReason> : null}
    </PairRows.Row>
  );
}

function keyed(godparents: ReadonlyArray<Godparent>): ReadonlyArray<KeyedGodparent> {
  return godparents.map((godparent, index) => ({
    godparent,
    key: `${String(index)} ${godparentName(godparent)}`,
  }));
}

function NamedGodparent({ godparent, outsider }: NamedGodparentProps): ReactNode {
  const { personId } = godparent;
  const remark = godparentRemark(godparent);
  return (
    <Box>
      {personId == null ? (
        outsider
      ) : (
        <PersonChip name={godparentName(godparent)} personId={personId} />
      )}
      {remark.length === 0 ? null : <ToldReason>{remark}</ToldReason>}
    </Box>
  );
}

function OutsiderChip({ name, personId }: OutsiderChipProps): ReactNode {
  return (
    <ChipButton onPress={() => pageAction('openGodparent')(name, personId)} part="outsider-chip">
      {name}
    </ChipButton>
  );
}

type GodparentLineProps = { person: Person };

type GodparentRowProps = { group: GodparentGroup; personId: string };

type KeyedGodparent = { godparent: Godparent; key: string };

type NamedGodparentProps = { godparent: Godparent; outsider: ReactNode };

type OutsiderChipProps = { name: string; personId: string };
