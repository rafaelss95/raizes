import type { ReactNode } from 'react';
import type { AncestorOrigins, OriginPlace } from '#source/client/family/ancestor-origins';
import { isViewer } from '#source/client/app/viewer';
import { HeadingSpace, Hint, SectionHeading } from '#source/client/design-system/section-heading';
import { ShareColor } from '#source/client/design-system/share-color';
import { ShareList, ShareSummary } from '#source/client/design-system/share-list';
import { ShareRing } from '#source/client/design-system/share-ring';
import { Paragraph } from '#source/client/design-system/typography';
import {
  PARENT_COUNT,
  UNKNOWN_KEY,
  weakestChosenLevel,
} from '#source/client/family/ancestor-origins';
import { isGuest } from '#source/client/family/family-store';
import { firstName } from '#source/client/family/names';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { HelpLabel } from '#source/client/features/common/help';
import {
  CIRCLE_LENGTH,
  countryColor,
  OriginColor,
  originArcs,
  originLegend,
  placeName,
  regionDetail,
} from '#source/client/origins/origin-shares';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { sharePercentText } from '#source/client/texts/percent-texts';

const GRANDPARENT_GENERATION_COUNT = 2;
const GREAT_GRANDPARENT_GENERATION_COUNT = 3;
const shareColors = {
  [OriginColor.BRAZIL]: ShareColor.GREEN,
  [OriginColor.FRANCE]: ShareColor.PINK,
  [OriginColor.ITALY]: ShareColor.PURPLE,
  [OriginColor.OTHER]: ShareColor.BROWN,
  [OriginColor.PORTUGAL]: ShareColor.BLUE,
  [OriginColor.RESERVED]: ShareColor.PALE,
  [OriginColor.SPAIN]: ShareColor.ORANGE,
  [OriginColor.UNKNOWN]: ShareColor.FAINT,
} satisfies Record<OriginColor, ShareColor>;

export function OriginSummary({ onOpen, origins, rootId }: OriginSummaryProps): ReactNode {
  const name = isViewer(rootId) ? null : firstName(rootId);
  const levels = ancestorOriginTexts.countedLevels(weakestChosenLevel());
  return (
    <>
      <SectionHeading>{ancestorOriginTexts.title(name)}</SectionHeading>
      <ShareSummary>
        <Ring origins={origins} rootId={rootId} />
        <Legend origins={origins} />
      </ShareSummary>
      <Hint space={HeadingSpace.BELOW}>
        <HelpLabel label={ancestorOriginTexts.helpLabel} text={ancestorOriginTexts.disclaimer}>
          {helpTexts().map((text) => (
            <Paragraph key={text}>{text}</Paragraph>
          ))}
        </HelpLabel>
      </Hint>
      <Bands onOpen={onOpen} origins={origins} />
      <Hint space={HeadingSpace.ABOVE}>
        {isGuest() ? `${levels} ${confidenceTexts.guestPath}` : levels}
      </Hint>
    </>
  );
}

function Bands({ onOpen, origins: { countries, reserved, unknown } }: BandsProps): ReactNode {
  return (
    <ShareList.Bands>
      {countries.map((country) => (
        <Country country={country} key={country.key} onOpen={onOpen} />
      ))}
      {unknown.share === 0 ? null : (
        <ShareList.Band
          color={shareColors[OriginColor.UNKNOWN]}
          name={ancestorOriginTexts.unknown}
          onPress={() => onOpen(UNKNOWN_KEY)}
          percent={sharePercentText(unknown.share)}
        />
      )}
      {reserved.share === 0 ? null : (
        <ShareList.Band
          color={shareColors[OriginColor.RESERVED]}
          name={ancestorOriginTexts.reserved}
          percent={sharePercentText(reserved.share)}
        />
      )}
    </ShareList.Bands>
  );
}

function Country({ country, onOpen }: CountryProps): ReactNode {
  const color = shareColors[countryColor(country)];
  return (
    <ShareList.Group>
      <ShareList.Band
        color={color}
        name={placeName(country)}
        onPress={() => onOpen(country.key)}
        percent={sharePercentText(country.share)}
      />
      {country.places.length === 0 ? null : (
        <ShareList.Rows>
          {country.places.map((region) => (
            <ShareList.Row
              color={color}
              detail={regionDetail(region)}
              key={region.key}
              name={region.name}
              onPress={() => onOpen(region.key)}
              percent={sharePercentText(region.share)}
            />
          ))}
        </ShareList.Rows>
      )}
    </ShareList.Group>
  );
}

function helpTexts(): ReadonlyArray<string> {
  return ancestorOriginTexts.help(
    sharePercentText(PARENT_COUNT ** -GRANDPARENT_GENERATION_COUNT),
    sharePercentText(PARENT_COUNT ** -GREAT_GRANDPARENT_GENERATION_COUNT),
  );
}

function Legend({ origins }: LegendProps): ReactNode {
  return (
    <ShareList.Legend>
      {originLegend(origins).map(({ color, name, share }) => (
        <ShareList.LegendItem
          color={shareColors[color]}
          key={name}
          name={name}
          percent={sharePercentText(share)}
        />
      ))}
    </ShareList.Legend>
  );
}

function Ring({ origins, rootId }: RingProps): ReactNode {
  const arcs = originArcs(origins).map(({ color, length, start }) => ({
    color: shareColors[color],
    length,
    start,
  }));
  return (
    <ShareRing arcs={arcs} circleLength={CIRCLE_LENGTH} label={ancestorOriginTexts.chart}>
      <FamilyMonogram personId={rootId} />
    </ShareRing>
  );
}

type BandsProps = LegendProps & PlaceOpener;

type CountryProps = PlaceOpener & ShownCountry;

type LegendProps = { origins: AncestorOrigins };

type OriginSummaryProps = PlaceOpener & RingProps;

type PlaceOpener = { onOpen: (key: string) => void };

type RingProps = LegendProps & RootPerson;

type RootPerson = { rootId: string };

type ShownCountry = { country: OriginPlace };
