import type { ReactNode } from 'react';
import type { FlowerPlace } from '#source/client/tree/flower-shape';
import { Flower, FlowerGroup } from '#source/client/design-system/tree/flower';
import { inRem } from '#source/client/page/text-scale';
import { bloomFlowers } from '#source/client/tree/flower-shape';

export function BirthdayFlowers({ places }: BirthdayFlowersProps): ReactNode {
  return places.map(({ moment, size, x, y }) => (
    <Flower key={moment} moment={moment} size={inRem(size)} x={x} y={y} />
  ));
}

export function Bloom(): ReactNode {
  return (
    <FlowerGroup>
      <BirthdayFlowers places={bloomFlowers} />
    </FlowerGroup>
  );
}

type BirthdayFlowersProps = { places: ReadonlyArray<FlowerPlace> };
