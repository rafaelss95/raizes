import type { ReactNode, RefObject } from 'react';
import { Autocomplete } from '@base-ui/react/autocomplete';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { TextPiece } from '#source/client/design-system/marked-text';
import type { MediaBadge, MediaPicture } from '#source/client/design-system/media-card';
import { IconButton } from '#source/client/design-system/button';
import { CloseIcon, SearchIcon } from '#source/client/design-system/icon';
import { MarkedText } from '#source/client/design-system/marked-text';
import { MediaBadges, Thumbnail } from '#source/client/design-system/media-card';
import { useKeyboardSpace } from '#source/client/design-system/use-keyboard-space';
import { useStartOfList } from '#source/client/design-system/window-body';
import { useWindowFrame, WindowBodyContext } from '#source/client/design-system/window-frame';
import { WindowLook, WindowShell } from '#source/client/design-system/window-shell';

const TYPED_REASON = 'input-change';
export const SearchWindow = { Document, Group, Heading, Hint, Jump, Person, Root };

function Document(props: DocumentProps): ReactNode {
  return (
    <Autocomplete.Item
      className="found-document search-result"
      data-part="found-document"
      onClick={({ currentTarget }) => {
        currentTarget.focus({ preventScroll: true });
        props.onPress();
      }}
      tabIndex={-1}
      value={props.id}
    >
      <Thumbnail picture={props.picture} />
      <span className="found-text">
        <b className="found-title">
          <MarkedText pieces={props.titlePieces} />
          <MediaBadges badges={props.badges} />
        </b>
        <small className="found-year">{props.note}</small>
        <span className="found-excerpt">
          <MarkedText pieces={props.excerptPieces} />
        </span>
      </span>
    </Autocomplete.Item>
  );
}

function Group(props: GroupProps): ReactNode {
  const { shownNumber } = props;
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shownNumber > 0) {
      group.current?.scrollIntoView({ block: 'start' });
    }
  }, [shownNumber]);
  return (
    <div className={props.isApart ? 'search-documents' : undefined} ref={group} role="presentation">
      {props.children}
    </div>
  );
}

function Heading(props: TextProps): ReactNode {
  return (
    <h3 className="search-heading" role="presentation">
      {props.children}
    </h3>
  );
}

function Hint(props: HintProps): ReactNode {
  return (
    <span>
      {props.keys.map((key) => (
        <kbd className="search-key" key={key}>
          {key}
        </kbd>
      ))}{' '}
      {props.children}
    </span>
  );
}

function Jump(props: JumpProps): ReactNode {
  return (
    <button className="search-jump" data-part="jump" onClick={props.onPress} type="button">
      {props.children}
    </button>
  );
}

function Person(props: PersonProps): ReactNode {
  return (
    <Autocomplete.Item
      className="search-result"
      data-part="search-result"
      onClick={({ currentTarget }) => {
        currentTarget.focus({ preventScroll: true });
        props.onPress();
      }}
      tabIndex={-1}
      value={props.id}
    >
      <span>{props.name}</span>
      {props.detail.length === 0 ? null : (
        <small className="search-result-kinship">{props.detail}</small>
      )}
    </Autocomplete.Item>
  );
}

function Root(props: RootProps): ReactNode {
  const { query, texts } = props;
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  useStartOfList(list, query);
  return (
    <WindowShell initialFocus={field} label={texts.name} look={WindowLook.SEARCH} popup={popup}>
      <Autocomplete.Root
        autoHighlight="always"
        highlightItemOnHover={false}
        inline
        keepHighlight
        mode="none"
        onValueChange={(value, { reason }) => {
          if (reason === TYPED_REASON) {
            props.onSearch(value);
          }
        }}
        open
        value={query}
      >
        <SearchHead field={field} popup={popup} search={props} />
        {props.jumps == null ? null : <div className="search-jumps">{props.jumps}</div>}
        <WindowBodyContext value={list}>
          <Autocomplete.List aria-label={texts.results} className="search-results" ref={list}>
            {props.children}
          </Autocomplete.List>
        </WindowBodyContext>
        <div aria-hidden="true" className="search-foot">
          {props.hints}
        </div>
      </Autocomplete.Root>
    </WindowShell>
  );
}

function SearchHead({ field, popup, search }: SearchHeadProps): ReactNode {
  const { onSearch, query, texts } = search;
  const { onClose } = useWindowFrame();
  useKeyboardSpace(popup);
  useLayoutEffect(() => field.current?.focus({ preventScroll: true }), [field]);
  return (
    <div className="search-head">
      <span className="search-icon">
        <SearchIcon />
      </span>
      <Autocomplete.Input
        aria-label={texts.name}
        className="search-field"
        data-part="search"
        enterKeyHint="go"
        placeholder={texts.name}
        ref={field}
        type="search"
      />
      {query.length === 0 ? null : (
        <button
          className="search-clear"
          data-part="clear"
          onClick={() => {
            onSearch('');
            field.current?.focus();
          }}
          type="button"
        >
          {texts.clear}
        </button>
      )}
      <IconButton icon={CloseIcon} label={texts.close} onPress={onClose} part="close" />
    </div>
  );
}

type DocumentProps = DocumentTexts & ResultPress;

type DocumentTexts = {
  badges: ReadonlyArray<MediaBadge>;
  excerptPieces: ReadonlyArray<TextPiece>;
  note: string;
  picture: MediaPicture;
  titlePieces: ReadonlyArray<TextPiece>;
};

type GroupProps = { children: ReactNode; isApart: boolean; shownNumber: number };

type HintProps = { children: string; keys: ReadonlyArray<string> };

type JumpProps = { children: string; onPress: () => void };

type PersonProps = PersonTexts & ResultPress;

type PersonTexts = { detail: string; name: string };

type ResultPress = { id: string; onPress: () => void };

type RootParts = { children: ReactNode; hints: ReactNode; jumps: ReactNode };

type RootProps = RootParts & RootSearch;

type RootSearch = { onSearch: (query: string) => void; query: string; texts: SearchWindowTexts };

type SearchHeadProps = {
  field: RefObject<HTMLInputElement | null>;
  popup: RefObject<HTMLDivElement | null>;
  search: RootSearch;
};

type SearchWindowTexts = { clear: string; close: string; name: string; results: string };

type TextProps = { children: string };
