import type { ReactNode } from 'react';
import { useStyleProperties } from '#source/client/design-system/style-properties';

export function Fireflies({ flights }: FirefliesProps): ReactNode {
  return flights.map((flight) => <Firefly flight={flight} key={Object.values(flight).join(' ')} />);
}

function Firefly({ flight }: FireflyProps): ReactNode {
  const firefly = useStyleProperties<HTMLSpanElement>(flight);
  return (
    <span className="firefly" ref={firefly}>
      <span className="firefly-light" />
    </span>
  );
}

type FirefliesProps = { flights: ReadonlyArray<FlightProperties> };

type FireflyProps = { flight: FlightProperties };

type FlightProperties = Readonly<Record<string, string>>;
