import type { ReactNode } from 'react';
import { BrandLogo } from '#source/client/design-system/brand-logo';

export const PageLayout = {
  Failure,
  FanNote,
  Footer,
  Hint,
  Island,
  Layers,
  Main,
  MapArea,
  Names,
  Panel,
  Shapes,
  Stage,
  Tree3D,
  Viewport,
} as const;
function Failure({ action, text, title }: FailureProps): ReactNode {
  return (
    <div className="start-failure" data-element="start-failure" hidden role="alert">
      <h2>{title}</h2>
      <p>{text}</p>
      <a className="button primary" href="/">
        {action}
      </a>
    </div>
  );
}

function FanNote(props: TextProps): ReactNode {
  return (
    <div className="fan-legend" role="note">
      <span className="dashed-line" />
      <span>{props.children}</span>
    </div>
  );
}

function Hint(): ReactNode {
  return <div data-element="hint" />;
}

function Footer(props: TextProps): ReactNode {
  return (
    <>
      <footer className="page-footer">{props.children}</footer>
      <div className="ghosts" data-element="ghosts" data-part="ghosts" />
    </>
  );
}

function Island({ children, name }: IslandProps): ReactNode {
  return (
    <div className="page-island" data-element={name}>
      {children}
    </div>
  );
}

function Layers(): ReactNode {
  return (
    <>
      <div data-element="windows" />
      <div data-element="discard" />
      <div data-element="profile-preview" />
      <div data-element="context-menu" />
      <div data-element="messages" />
      <div data-element="recollection-card" />
    </>
  );
}

function Main(props: ContentProps): ReactNode {
  return (
    <main className="page-main">
      <section className="tab-tree" data-element="tab-tree">
        {props.children}
      </section>
    </main>
  );
}

function MapArea(props: LabelProps): ReactNode {
  return (
    <section aria-label={props.label} className="family-map" data-element="family-map" hidden>
      <div className="map-filters" data-element="map-filters" />
      <div className="map-area" data-element="map-area" />
    </section>
  );
}

function Names({ label, subtitle }: NamesProps): ReactNode {
  return (
    <div className="page-header-names">
      <h1 aria-label={label} className="site-title">
        <span aria-label={label} className="brand" data-label={label} role="img" tabIndex={0}>
          <BrandLogo />
        </span>
        <span aria-hidden="true" className="full-title">
          {label}
        </span>
      </h1>
      <div className="subtitle">{subtitle}</div>
    </div>
  );
}

function Panel(): ReactNode {
  return (
    <aside aria-live="polite" className="panel person-panel" data-element="person-panel" hidden />
  );
}

function Shapes(): ReactNode {
  return (
    <div hidden>
      <svg aria-hidden="true">
        <defs>
          <path d="M0 0C3.5-4.6 10-5.2 16 0 10 5.2 3.5 4.6 0 0Z" id="leaf-shape" />
          <path
            d="M2 2L22 22M10.41 10.41a2 2 0 1 1-2.83-2.83M13.5 13.5L6 21M18 12L21 15M3.59 3.59A2 2 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59M21 15V5a2 2 0 0 0-2-2H9"
            id="missing-picture-shape"
          />
          <g id="locked-page-drawing">
            <path className="page-paper" d="M0 0H120V160H0Z" />
            <path className="page-frame" d="M6 6H114V154H6ZM9 9H111V151H9Z" />
            <path className="page-title" d="M38 24H82M48 31H72" />
            <path
              className="page-ink"
              d="M20 46H100M20 54H94M20 62H98M20 70H76M20 86H100M20 94H90M20 102H97M20 110H60"
            />
            <path
              className="page-signature"
              d="M66 132C70 122 74 122 73 130S79 136 82 127 88 126 88 131 95 134 101 125M62 138H104"
            />
          </g>
        </defs>
      </svg>
    </div>
  );
}

function Stage(props: ContentProps): ReactNode {
  return (
    <>
      <div data-element="filters-place" />
      <div className="stage" data-element="stage">
        <div className="reading-pane" data-element="reading-pane" hidden />
        {props.children}
      </div>
    </>
  );
}

function Tree3D(props: LabelProps): ReactNode {
  return (
    <section
      aria-label={props.label}
      className="tree-3d"
      data-element="tree-3d"
      hidden
      tabIndex={0}
    />
  );
}

function Viewport(props: ContentProps): ReactNode {
  return (
    <div className="viewport" data-element="viewport">
      <div aria-hidden="true" className="fireflies" data-element="fireflies" />
      <div aria-hidden="true" className="falling-leaves" data-element="falling-leaves" />
      <div aria-hidden="true" className="generation-stripes" data-element="generation-stripes" />
      <div className="camera" data-element="camera">
        <div className="world" data-element="world" />
      </div>
      <div aria-hidden="true" className="generation-labels" data-element="generation-labels" />
      <div aria-hidden="true" className="minimap" data-element="minimap">
        <svg className="minimap-tree" data-element="minimap-tree" />
        <div className="minimap-frame" data-element="minimap-frame" />
      </div>
      <div className="fan-families" data-element="fan-families" />
      {props.children}
    </div>
  );
}

type ContentProps = { children: ReactNode };

type FailureProps = { action: string; text: string; title: string };

type IslandName = { name: string };

type IslandProps = ContentProps & IslandName;

type LabelProps = { label: string };

type NamesProps = { label: string; subtitle: string };

type TextProps = { children: string };
