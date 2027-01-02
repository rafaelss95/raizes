import type { ReactNode } from 'react';
import '#source/client/design-system/fact-parts.css';
import { useStyleProperties } from '#source/client/design-system/style-properties';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function FactPlace(props: FactPartProps): ReactNode {
  return <span className="fact-place">{props.children}</span>;
}

export function FactReason(props: FactPartProps): ReactNode {
  return <div className="twin-reason">{props.children}</div>;
}

export function FactSource(props: FactPartProps): ReactNode {
  return <div className="origin">{props.children}</div>;
}

export function MarkedSource({ children, color }: MarkedSourceProps): ReactNode {
  return (
    <div className="origin">
      {color == null ? null : <SourceDot color={color} />}
      <span>{children}</span>
    </div>
  );
}

export function NamedSources(props: NamedSourcesProps): ReactNode {
  return (
    <div data-part="fact-evidence">
      <Words className="fact-evidence-name" tag={WordsTag.NAME}>
        {props.name}
      </Words>
      {props.children}
    </div>
  );
}

export function QuietWords(props: FactPartProps): ReactNode {
  return <span className="fact-origin">{props.children}</span>;
}

function SourceDot({ color }: SourceDotProps): ReactNode {
  const dot = useStyleProperties<HTMLSpanElement>({ background: color });
  return <span className="fact-dot" data-part="fact-dot" ref={dot} />;
}

type FactPartProps = { children: ReactNode };

type MarkedSourceProps = { children: ReactNode; color: string | null };

type NamedSourcesProps = { children: ReactNode; name: string };

type SourceDotProps = { color: string };
