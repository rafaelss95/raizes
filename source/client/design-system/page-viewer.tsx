import type { ReactNode } from 'react';
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type { ScreenArea } from '#source/client/design-system/area-map';
import type { ShownPage, SlideWords } from '#source/client/design-system/page-slide';
import type { ViewerFlight } from '#source/client/design-system/viewer-flight';
import { useFirstFocus, useKeys } from '#source/client/design-system/focus';
import { iconPaths } from '#source/client/design-system/icon-paths';
import { noop } from '#source/client/design-system/noop';
import { PageSlide } from '#source/client/design-system/page-slide';
import { useMotionReduced } from '#source/client/design-system/use-screen';
import { useViewerFlight } from '#source/client/design-system/viewer-flight';
import '#source/client/design-system/page-viewer.css';

export function PageViewer(props: PageViewerProps): ReactNode {
  const { homeOf, pages, place, texts } = props;
  const { closeAt, night, openAt, strip } = useViewerFlight(homeOf);
  const { leave, showPlace, turn } = useTurns({ closeAt, openAt, strip, viewer: props });
  useKeys(
    useMemo(
      () =>
        new Map([
          ['ArrowLeft', (): void => turn(-1)],
          ['ArrowRight', (): void => turn(1)],
          ['Escape', leave],
        ]),
      [leave, turn],
    ),
  );
  return (
    <fieldset aria-label={texts.label} className="page-viewer" data-part="page-viewer">
      <div className="page-viewer-night" ref={night} />
      <div className="page-viewer-bar">
        <h3 aria-live="polite" className="page-viewer-title" data-part="viewer-title">
          {pages[place]?.title}
        </h3>
        <CloseButton label={texts.close} onPress={leave} />
      </div>
      <div
        className="page-viewer-strip"
        onClick={leave}
        onScroll={showPlace}
        ref={strip}
        role="presentation"
      >
        {pages.map((page, index) => (
          <PageSlide
            isNear={Math.abs(index - place) <= 1}
            key={page.key}
            page={page}
            words={texts.words}
          />
        ))}
      </div>
      <Turns last={pages.length - 1} onTurn={turn} place={place} texts={texts} />
    </fieldset>
  );
}

function CloseButton({ label, onPress }: CloseButtonProps): ReactNode {
  const button = useFirstFocus<HTMLButtonElement>();
  return (
    <button
      aria-label={label}
      className="scene-button sheet-turn"
      data-label={label}
      data-part="viewer-close"
      onClick={onPress}
      ref={button}
      type="button"
    >
      <SceneIcon path={iconPaths.close} />
    </button>
  );
}

function SceneIcon({ path }: SceneIconProps): ReactNode {
  return (
    <svg aria-hidden="true" className="scene-icon" viewBox="0 0 24 24">
      <path d={path} />
    </svg>
  );
}

function TurnButton(props: TurnButtonProps): ReactNode {
  return (
    <button
      aria-label={props.label}
      className="scene-button sheet-turn"
      data-label={props.label}
      disabled={props.isDisabled}
      onClick={props.onPress}
      type="button"
    >
      <SceneIcon path={props.path} />
    </button>
  );
}

function Turns({ last, onTurn, place, texts }: TurnsProps): ReactNode {
  return (
    <div className="page-viewer-turns">
      <TurnButton
        isDisabled={place === 0}
        label={texts.previous}
        onPress={() => onTurn(-1)}
        path={iconPaths.back}
      />
      <span className="page-viewer-place" data-part="viewer-place">
        {texts.place}
      </span>
      <TurnButton
        isDisabled={place === last}
        label={texts.next}
        onPress={() => onTurn(1)}
        path={iconPaths.forward}
      />
    </div>
  );
}

function useTurns({ closeAt, openAt, strip, viewer }: TurnsGear): ViewerTurns {
  const { onLeft, onPlace, pages, place } = viewer;
  const isClosing = useRef(false);
  const opened = useRef(place);
  const isStill = useMotionReduced();
  const { length } = pages;
  const placeNow = useCallback((): number => {
    const { clientWidth = 0, scrollLeft = 0 } = strip.current ?? {};
    const shown = Math.round(scrollLeft / Math.max(1, clientWidth));
    return Math.min(length - 1, Math.max(0, shown));
  }, [length, strip]);
  useLayoutEffect(() => openAt(opened.current), [openAt]);
  const close = useCallback(async () => {
    await closeAt(placeNow());
    onLeft();
  }, [closeAt, onLeft, placeNow]);
  const leave = useCallback(() => {
    if (!isClosing.current) {
      isClosing.current = true;
      close().catch(noop);
    }
  }, [close]);
  const showPlace = useCallback(() => {
    if (!isClosing.current) {
      onPlace(placeNow());
    }
  }, [onPlace, placeNow]);
  const turn = useCallback(
    (step: number) =>
      strip.current?.scrollTo({
        behavior: isStill ? 'auto' : 'smooth',
        left: (placeNow() + step) * strip.current.clientWidth,
      }),
    [isStill, placeNow, strip],
  );
  return { leave, showPlace, turn };
}

type CloseButtonProps = { label: string; onPress: () => void };

type PageViewerProps = {
  homeOf: (place: number) => ScreenArea;
  onLeft: () => void;
  onPlace: (place: number) => void;
  pages: ReadonlyArray<ShownPage>;
  place: number;
  texts: ViewerTexts;
};

type SceneIconProps = { path: string };

type TurnButtonParts = { isDisabled: boolean; path: string };

type TurnButtonProps = CloseButtonProps & TurnButtonParts;

type TurnsGear = Omit<ViewerFlight, 'night'> & TurnsViewer;

type TurnsProps = {
  last: number;
  onTurn: (step: number) => void;
  place: number;
  texts: ViewerTexts;
};

type TurnsViewer = { viewer: PageViewerProps };

type ViewerTexts = {
  close: string;
  label: string;
  next: string;
  place: string;
  previous: string;
  words: SlideWords;
};

type ViewerTurns = { leave: () => void; showPlace: () => void; turn: (step: number) => void };
