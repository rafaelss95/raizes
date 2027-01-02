import { renderToStaticMarkup } from 'react-dom/server';
import { PageIsland, pageIslands } from '#source/client/features/page-shell/page-islands';

export const SAMPLE_MARKUP = `
<div data-element="opening" hidden></div>
<header data-element="page-header">
  ${islandHtml(PageIsland.HEADER_TOOLS)}
</header>
<div class="stage" data-element="stage">
  <div data-element="tab-tree">${islandHtml(PageIsland.VIEW_SWITCH)}</div>
  ${islandHtml(PageIsland.READING_TOOLS)}
  <div data-element="reading-pane"></div>
  <div data-element="family-map"><div data-element="map-filters"></div><div data-element="map-area"></div></div>
  <div data-element="tree-3d"></div>
  <div data-element="viewport">
    <div data-element="falling-leaves"></div>
    <div data-element="world"><div data-element="hit-card" class="card filter-hit" data-part="card"></div></div>
    ${islandHtml(PageIsland.TREE_TOOLS)}
  </div>
</div>
<div data-element="filters-place"></div>
<aside data-element="person-panel" class="panel" hidden></aside>
<div data-element="hint"></div>
<div data-element="messages"></div>
<div data-element="document" hidden></div>
<div data-element="sample-modal" class="suggestion-modal" data-screen hidden>
  <div data-element="sample-box" class="list-box suggestion-box">
    <div data-element="sample-field"><select data-element="sample-person"></select></div>
    <textarea data-element="sample-message"></textarea>
  </div>
</div>
<div data-element="discard"></div>
<div data-element="start-failure" hidden></div>
<div data-element="windows"></div>
<div data-element="profile-preview"></div>
<div data-element="recollection-card"></div>
`;

function islandHtml(name: PageIsland): string {
  return `<div data-element="${name}">${renderToStaticMarkup(pageIslands[name])}</div>`;
}
