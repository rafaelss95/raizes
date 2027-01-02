import type { ReactNode } from 'react';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { PETAL_PATH, petalAngles } from '#source/client/design-system/tree/flower-petals';

export function Flower({ moment, size, x, y }: FlowerProps): ReactNode {
  const flower = useStyleProperties<HTMLElement>({
    '--moment': `${String(moment)}ms`,
    '--position-x': x,
    '--position-y': y,
    '--size': size,
  });
  return (
    <span aria-hidden="true" className="flower" data-part="flower" ref={flower}>
      <FlowerDrawing />
    </span>
  );
}

export function FlowerGroup({ children }: FlowerGroupProps): ReactNode {
  return <span className="bloom">{children}</span>;
}

export function InlineFlower({ moment, size }: InlineFlowerProps): ReactNode {
  const flower = useStyleProperties<HTMLElement>({
    '--moment': `${String(moment)}ms`,
    '--size': size,
  });
  return (
    <span aria-hidden="true" className="flower inline" ref={flower}>
      <FlowerDrawing />
    </span>
  );
}

function FlowerDrawing(): ReactNode {
  return (
    <svg className="flower-drawing" viewBox="-8 -8 16 16">
      {petalAngles.map((angle) => (
        <path
          className="flower-petal"
          d={PETAL_PATH}
          key={angle}
          transform={`rotate(${String(angle)})`}
        />
      ))}
      <circle className="flower-center" r="1.900" />
    </svg>
  );
}

type FlowerDetails = { x: string; y: string };

type FlowerGroupProps = { children: ReactNode };

type FlowerProps = FlowerDetails & InlineFlowerProps;

type InlineFlowerProps = { moment: number; size: string };
