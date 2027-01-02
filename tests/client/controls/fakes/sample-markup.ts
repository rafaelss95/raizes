export const SAMPLE_MARKUP = `
<div data-element="opening" hidden></div>
<header data-element="page-header">
  <button data-element="search-trigger"><kbd data-element="search-shortcut"></kbd></button>
  <button data-element="search-button"></button>
  <div data-element="bell"><div><button data-element="notifications-button"></button></div></div>
  <button data-element="filters-button"><span data-element="filters-badge" hidden></span></button>
  <nav data-element="menu"><button data-element="menu-button"></button></nav>
</header>
<div class="stage" data-element="stage">
  <div data-element="views"><button data-element="tab-tree"></button></div>
  <div data-element="reading-pane"></div>
  <div data-element="family-map"><div data-element="map-filters"></div><div data-element="map-area"></div></div>
  <div data-element="tree-3d"></div>
  <div data-element="viewport">
    <div data-element="falling-leaves"></div>
    <div data-element="world"><div data-element="hit-card" class="card filter-hit" data-part="card"></div></div>
    <button data-element="focus-root-button"></button>
    <button data-element="legend-button"></button>
    <div data-element="legend-place"></div>
    <button data-element="full-screen-button" data-full-screen data-label="Expand"></button>
  </div>
</div>
<div data-element="filters-place"></div>
<aside data-element="person-panel" class="panel" hidden></aside>
<div data-element="hint"></div>
<div data-element="messages"></div>
<button data-element="suggestion-button"></button>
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
