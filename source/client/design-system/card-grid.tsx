import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';
import '#source/client/design-system/card-grid.css';

function CardGridItem(props: CardGridItemProps): ReactNode {
  return (
    <div data-part="card-item">
      {props.children}
      {props.excerpts?.map(({ content, key, onPress }) => (
        <Pressable className="card-excerpt" key={key} onPress={onPress} part="excerpt">
          {content}
        </Pressable>
      ))}
    </div>
  );
}

function CardGridSection(props: CardGridSectionProps): ReactNode {
  return (
    <section data-part="card-section">
      <Words className="card-grid-title" tag={WordsTag.HEADING_3}>
        {props.title}
      </Words>
      <div className="card-grid">{props.children}</div>
    </section>
  );
}

export const CardGrid = { Item: CardGridItem, Section: CardGridSection } as const;

type CardExcerpt = { content: ReactNode; key: string; onPress: () => void };

type CardGridItemProps = { children: ReactNode; excerpts?: ReadonlyArray<CardExcerpt> | undefined };

type CardGridSectionProps = { children: ReactNode; title: string };
