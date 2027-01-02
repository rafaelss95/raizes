import type { ReactNode } from 'react';
import '#source/client/design-system/card-grid.css';

function CardGridItem(props: CardGridItemProps): ReactNode {
  return (
    <div data-part="card-item">
      {props.children}
      {props.excerpts?.map(({ content, key, onPress }) => (
        <button
          className="card-excerpt"
          data-part="excerpt"
          key={key}
          onClick={onPress}
          type="button"
        >
          {content}
        </button>
      ))}
    </div>
  );
}

function CardGridSection(props: CardGridSectionProps): ReactNode {
  return (
    <section data-part="card-section">
      <h3 className="card-grid-title">{props.title}</h3>
      <div className="card-grid">{props.children}</div>
    </section>
  );
}

export const CardGrid = { Item: CardGridItem, Section: CardGridSection } as const;

type CardExcerpt = { content: ReactNode; key: string; onPress: () => void };

type CardGridItemProps = { children: ReactNode; excerpts?: ReadonlyArray<CardExcerpt> | undefined };

type CardGridSectionProps = { children: ReactNode; title: string };
