import type { ReactNode } from 'react';
import type { GodparentBaptism } from '#source/client/godparents/godparent-baptisms';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { useFamily } from '#source/client/app/use-page-state';
import { ChipButton, ChipSize } from '#source/client/design-system/chip-button';
import { Alignment, Space, Stack } from '#source/client/design-system/layout';
import { List, ListLook } from '#source/client/design-system/list';
import {
  Heading,
  HeadingLevel,
  Leading,
  Paragraph,
  Text,
  TextSize,
  TextTone,
  TextWeight,
} from '#source/client/design-system/typography';
import { byGender } from '#source/client/family/relatives';
import { DocumentCard } from '#source/client/features/common/document-card';
import { PageWindow } from '#source/client/features/common/page-window';
import { baptismsWithGodparent } from '#source/client/godparents/godparent-baptisms';
import { godparentWindowTexts } from '#source/client/texts/godparent-window-texts';
import { windowTitles } from '#source/client/texts/window-titles';

export function GodparentScreen({ onClose, value }: ScreenProps): ReactNode {
  useFamily();
  const baptisms = baptismsWithGodparent(value);
  const name = baptisms.at(0)?.name ?? '';
  return (
    <PageWindow title={windowTitles.godparent}>
      <Stack gap={Space.LARGE}>
        <Stack gap={Space.SMALL}>
          <Heading leading={Leading.TIGHT} level={HeadingLevel.THREE} size={TextSize.SIZE_20}>
            {name}
          </Heading>
          <Line>{godparentWindowTexts.count(baptisms.length)}</Line>
          {baptisms.length > 1 ? (
            <Line tone={TextTone.SOFT}>{godparentWindowTexts.caution}</Line>
          ) : null}
        </Stack>
        <List.Root look={ListLook.DIVIDED}>
          {baptisms.map((baptism) => (
            <List.Item key={`${baptism.childId ?? ''} ${baptism.childName} ${baptism.moment}`}>
              <Baptism baptism={baptism} onLeave={onClose} shownName={name} />
            </List.Item>
          ))}
        </List.Root>
      </Stack>
    </PageWindow>
  );
}

function Baptism({ baptism, onLeave, shownName }: BaptismProps): ReactNode {
  const { childId, documents, moment, name, note, parents } = baptism;
  const written = name === shownName && note.length === 0 ? '' : `${name}. ${note}`.trim();
  const lines = [moment, parents, written].filter((line) => line.length > 0);
  return (
    <>
      <Stack align={Alignment.START} gap={Space.SMALL}>
        <Text size={TextSize.SIZE_13} tone={TextTone.SOFT}>
          {byGender(childId ?? '', godparentWindowTexts.godchild)}
        </Text>
        <Godchild baptism={baptism} onLeave={onLeave} />
      </Stack>
      {lines.map((line) => (
        <Line key={line}>{line}</Line>
      ))}
      {documents.length === 0 ? <MissingDocument /> : null}
      {documents.map((familyDocument) => (
        <DocumentCard familyDocument={familyDocument} key={familyDocument.id} />
      ))}
    </>
  );
}

function Godchild({ baptism: { childId, childName }, onLeave }: GodchildProps): ReactNode {
  if (childId == null) {
    return (
      <Text size={TextSize.SIZE_16} weight={TextWeight.BOLD}>
        {childName}
      </Text>
    );
  }
  return (
    <ChipButton
      onPress={() => {
        onLeave();
        pageAction('openPerson')(childId);
        pageAction('selectPerson')(childId);
      }}
      size={ChipSize.LARGE}
    >
      {childName}
    </ChipButton>
  );
}

function Line({ children, tone }: LineProps): ReactNode {
  return (
    <Paragraph leading={Leading.READING} size={TextSize.SIZE_14} tone={tone}>
      {children}
    </Paragraph>
  );
}

function MissingDocument(): ReactNode {
  const isGuest = useFamily().isGuest === true;
  return (
    <Line>
      {isGuest ? godparentWindowTexts.documentClosed : godparentWindowTexts.documentMissing}
    </Line>
  );
}

type BaptismProps = { baptism: GodparentBaptism; onLeave: () => void; shownName: string };

type GodchildProps = { baptism: GodparentBaptism; onLeave: () => void };

type LineProps = { children: string; tone?: TextTone | undefined };
