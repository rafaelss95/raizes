import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';
import '#source/client/design-system/term-list.css';

export const TermList = { Links, Places, Root, Sources, Term };

function Links(props: LinksProps): ReactNode {
  return (
    <>
      <Words className="term-links-title" tag={WordsTag.HEADING_4}>
        {props.title}
      </Words>
      <ul className="term-links">
        {props.links.map(({ key, label, onPress }) => (
          <li className="term-link-item" key={key}>
            <Pressable className="term-link" onPress={onPress} part="term-link">
              {label}
            </Pressable>
          </li>
        ))}
      </ul>
    </>
  );
}

function Places(props: PlacesProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <dd>
      <Pressable
        className="disclosure-button"
        isExpanded={isOpen}
        onPress={() => setIsOpen(!isOpen)}
      >
        {props.label}
      </Pressable>
      {isOpen ? <div className="term-places">{props.children}</div> : null}
    </dd>
  );
}

function Root(props: RootProps): ReactNode {
  return <dl>{props.children}</dl>;
}

function Sources(props: RootProps): ReactNode {
  return (
    <Words className="term-sources" tag={WordsTag.PARAGRAPH}>
      {props.children}
    </Words>
  );
}

function Term(props: TermProps): ReactNode {
  const { isChosen } = props;
  const term = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isChosen) {
      term.current?.scrollIntoView({ block: 'center' });
    }
  }, [isChosen]);
  return (
    <div aria-current={isChosen ? 'true' : undefined} className="term" data-part="term" ref={term}>
      <dt className="term-name">{props.name}</dt>
      <dd>{props.meaning}</dd>
      {props.note == null ? null : <dd className="term-note">{props.note}</dd>}
      {props.children}
    </div>
  );
}

type LinksProps = { links: ReadonlyArray<TermLink>; title: string };

type PlacesProps = { children: ReactNode; label: string };

type RootProps = { children: ReactNode };

type TermLink = { key: string; label: string; onPress: () => void };

type TermProps = {
  children: ReactNode;
  isChosen: boolean;
  meaning: string;
  name: string;
  note: string | null;
};
