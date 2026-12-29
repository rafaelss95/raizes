export const SAMPLE_MARKUP = `
<header>
  <div id="header-search">
    <input id="search"/><button id="search-clear" hidden></button>
  </div>
  <button id="search-toggle"></button>
  <div id="search-results" hidden></div>
  <button id="theme-button"></button>
  <button id="filters-button"><span id="filters-badge" hidden></span></button>
  <button id="menu-button" class="news"></button>
  <nav id="menu">
    <button class="menu-item" data-opens="access" hidden id="access-item"></button>
    <button class="menu-item" data-opens="birthdays"></button>
    <button class="menu-item" data-opens="documents"></button>
    <button class="menu-item" data-opens="journey"></button>
    <button class="menu-item" data-opens="kinship"></button>
    <button class="menu-item" data-opens="opening"></button>
    <button class="menu-item" data-opens="share"></button>
    <button class="menu-item" data-opens="start"></button>
    <button class="menu-item" data-opens="timeline"></button>
    <button class="menu-item" data-opens="tree3D"></button>
    <button class="menu-item" data-opens="sources-button"></button>
    <button class="menu-item"></button>
  </nav>
</header>
<div class="stage">
  <div id="views"><button id="tab-tree"></button></div>
  <div id="reading-pane"></div>
  <div id="viewport">
    <div id="world"><div id="hit-card" class="card legend-hit"></div></div>
    <button id="focus-root-button"></button>
    <button id="legend-button"></button>
    <div id="legend-popup" class="legend-popup">
      <button id="legend-direct" class="legend-filter" data-filter="direct"></button>
      <button id="legend-other" class="legend-filter" data-filter="other"></button>
    </div>
    <button id="full-screen-button" data-full-screen data-label="Expand"></button>
  </div>
</div>
<aside id="filters-drawer">
  <div id="reach-field">
    <select id="reach-select" aria-labelledby="reach-label">
      <option value="direct">Direct</option>
      <option value="siblings">Siblings</option>
      <option value="complete">Complete</option>
    </select>
  </div>
  <div id="branches-field">
    <button id="branches-button"><span id="branches-text"></span></button>
    <div id="branches-list" hidden>
      <div id="branch-lago" class="multiselect-option" data-branch="lago"></div>
      <div id="branch-bosque" class="multiselect-option" data-branch="bosque"></div>
    </div>
  </div>
  <button id="help-reach" class="help-button" data-tooltip="reach"></button>
  <div id="tooltip-reach" hidden></div>
  <button id="help-branches" class="help-button" data-tooltip="branches"></button>
  <div id="tooltip-branches" hidden></div>
  <button id="filters-reset"></button>
  <button id="filters-close"></button>
</aside>
<aside id="person-panel" class="panel" hidden><button id="close-panel"></button></aside>
<div id="hint"></div>
<div id="notice"><span id="notice-text"></span><button id="notice-undo" hidden></button></div>
<div id="toast" hidden></div>
<button id="suggestion-button"></button>
<button id="hypotheses-button"></button>
<button id="sources-button"></button>
<div id="document" hidden></div>
<div id="birthdays-modal" hidden></div>
<div id="suggestion-modal" class="suggestion-modal" hidden>
  <div id="suggestion-box" class="suggestion-box">
    <form id="suggestion-form">
      <div id="suggestion-sender-field"><select id="suggestion-sender"></select></div>
      <div id="suggestion-sender-other-field"><input id="suggestion-sender-other"/></div>
      <button id="suggestion-change-name" class="change-name" hidden></button>
      <div id="suggestion-person-field"><select id="suggestion-person"></select></div>
      <textarea id="suggestion-message"></textarea>
      <button id="suggestion-attach"></button><input id="suggestion-files"/>
      <ul id="suggestion-attachments"></ul>
      <p id="suggestion-status"></p>
      <button id="suggestion-cancel"></button>
      <button id="suggestion-send"></button>
    </form>
  </div>
</div>
<div id="hypotheses-modal" class="suggestion-modal" hidden>
  <div class="list-box dialog-body">
    <div id="row-outside" class="row">
      <p class="lead"> Lago </p>
      <h3 id="title-outside" class="row-title">Is Gil
        a cousin?<span class="badge-corner"><b class="badge warning">Outside</b></span></h3>
      <a id="row-link"></a>
    </div>
    <div id="row-inside" class="row">
      <h3 class="row-title">Born in 1930<span class="badge-corner"><b class="badge">Inside</b></span></h3>
    </div>
    <div id="row-plain" class="row"></div>
    <button id="hypotheses-close" data-close></button>
  </div>
</div>
<div id="sources-modal" class="suggestion-modal" hidden>
  <button id="sources-close" data-close></button>
</div>
<div id="hypothesis-modal" class="suggestion-modal" hidden>
  <div class="suggestion-box">
    <form id="hypothesis-form">
      <p id="hypothesis-branch"></p><p id="hypothesis-meaning"></p><p id="hypothesis-name"></p>
      <div><select id="hypothesis-sender"></select></div>
      <div id="hypothesis-sender-other-field"><input id="hypothesis-sender-other"/></div>
      <button id="hypothesis-change-name" class="change-name" hidden></button>
      <div>
        <select id="hypothesis-action">
          <option value="aprovar">Approve</option>
          <option value="ajuste">Correct</option>
        </select>
      </div>
      <label id="hypothesis-detail-label"></label>
      <textarea id="hypothesis-message"></textarea>
      <p id="hypothesis-status"></p>
      <button id="hypothesis-cancel"></button>
      <button id="hypothesis-send"></button>
    </form>
  </div>
</div>
<div id="confirm-modal" class="suggestion-modal" hidden>
  <button id="confirm-keep"></button><button id="confirm-discard"></button>
</div>
<div id="start-modal" hidden>
  <p id="start-text"></p><input id="start-search"/><div id="start-list"></div>
  <button id="start-dismiss" data-dismiss></button>
</div>
`;
