export const SAMPLE_MARKUP = `
<header data-element="page-header">
  <button data-element="search-trigger"><kbd data-element="search-shortcut"></kbd></button>
  <button data-element="search-button"></button>
  <div data-element="bell">
    <button data-element="notifications-button"><span data-element="notifications-badge" hidden></span></button>
    <div data-element="notifications-panel" hidden>
      <button data-element="notifications-read-all" hidden></button>
      <button data-element="notifications-close" data-dismiss data-part="close"></button>
      <div data-element="notifications-body" class="window-body"></div>
      <div data-element="email-news" hidden>
        <input data-element="email-news-choice" type="checkbox">
        <button data-element="email-news-test" hidden></button>
      </div>
    </div>
  </div>
  <button data-element="filters-button"><span data-element="filters-badge" hidden></span></button>
  <button data-element="menu-button" class="news"></button>
  <nav data-element="menu"><div data-element="menu-list"><div data-element="menu-settings"></div></div>
    <button class="menu-item" data-opens="paths"></button>
    <button class="menu-item" data-opens="appearance"></button>
    <button class="menu-item" data-opens="dates"></button>
    <button class="menu-item" data-opens="glossary"></button>
    <button class="menu-item" data-opens="stories"></button>
    <button class="menu-item" data-opens="book"></button>
    <button class="menu-item" data-opens="export"></button>
    <button class="menu-item" data-opens="presentation"></button>
    <button class="menu-item" data-opens="origins"></button>
    <button class="menu-item" data-opens="progress"></button>
    <button class="menu-item" data-opens="questions"></button>
    <button class="menu-item" data-opens="recollection"></button>
    <button class="menu-item" data-opens="start"></button>
    <button class="menu-item" data-element="sent-suggestions" data-opens="suggestions"><span></span></button>
    <button class="menu-item" data-opens="archive"></button>
    <button class="menu-item"></button>
  </nav>
</header>
<div class="stage" data-element="stage">
  <div data-element="views"><button data-element="tab-tree"></button></div>
  <div data-element="reading-pane"></div>
  <div data-element="family-map"></div>
  <div data-element="tree-3d"></div>
  <div data-element="viewport">
    <div data-element="world"><div data-element="hit-card" class="card filter-hit" data-part="card"></div></div>
    <button data-element="focus-root-button"></button>
    <button data-element="legend-button"></button>
    <div data-element="legend-popup" class="legend-popup"></div>
    <button data-element="full-screen-button" data-full-screen data-label="Expand"></button>
  </div>
</div>
<aside data-element="filters-drawer">
  <div data-element="reach-field">
    <select data-element="reach-select" aria-labelledby="reach-label">
      <option value="direct">Direct</option>
      <option value="siblings">Siblings</option>
      <option value="complete">Complete</option>
    </select>
  </div>
  <div data-element="first-trait-fields"></div>
  <div data-element="last-trait-fields"></div>
  <div data-element="branches-field">
    <button data-element="branches-button"><span data-element="branches-text"></span></button>
    <div data-element="branches-list" hidden>
      <div data-element="branch-lago" class="multiselect-option" data-option="lago"></div>
      <div data-element="branch-bosque" class="multiselect-option" data-option="bosque"></div>
    </div>
  </div>
  <div data-element="confirmation-field">
    <button data-element="confirmation-button"><span data-element="confirmation-text"></span></button>
    <div data-element="confirmation-list" hidden>
      <div class="multiselect-option" data-option="document"></div>
      <div class="multiselect-option" data-option="family"></div>
      <div class="multiselect-option" data-element="confirmation-very-probable" data-option="very-probable"></div>
      <div class="multiselect-option" data-element="confirmation-probable" data-option="probable"></div>
    </div>
  </div>
  <button aria-label="Alcance" data-element="help-reach" class="help-button" data-help="reach"></button>
  <div data-element="help-text-reach" hidden>Quem aparece.</div>
  <button data-element="help-branches" class="help-button" data-help="branches"></button>
  <div data-element="help-text-branches" hidden>Cada ramo.</div>
  <button data-element="filters-reset"></button>
  <button data-element="filters-close"></button>
</aside>
<aside data-element="person-panel" class="panel" hidden><button data-element="close-panel"></button></aside>
<div data-element="hint"></div>
<div data-element="notice"><span data-element="notice-text"></span><button data-element="notice-undo" hidden></button></div>
<div data-element="toast" hidden></div>
<button data-element="suggestion-button"></button>
<div data-element="search-modal" hidden>
  <input data-element="search"/><button data-element="search-clear" hidden></button>
  <button data-element="search-close" data-dismiss data-part="close"></button>
  <div data-element="search-jumps" hidden><button data-element="search-jump-people"></button><button data-element="search-jump-documents"></button></div>
  <div data-element="search-results"><div data-element="search-people"></div><div data-element="search-documents"></div></div>
</div>
<div data-element="document" hidden></div>
<div data-element="dates-modal" hidden></div>
<div data-element="glossary-modal" hidden></div>
<div data-element="kinship-modal" hidden></div>
<div data-element="stories-modal" hidden></div>
<div data-element="calendar-modal" hidden></div>
<div data-element="export-modal" hidden></div>
<div data-element="suggestion-modal" class="suggestion-modal" hidden>
  <div data-element="suggestion-box" class="suggestion-box">
    <form data-element="suggestion-form">
      <div data-element="suggestion-sender-field"><select data-element="suggestion-sender"></select></div>
      <div data-element="suggestion-sender-other-field"><input data-element="suggestion-sender-other"/></div>
      <button data-element="suggestion-change-name" class="change-name" hidden></button>
      <div data-element="suggestion-person-field"><select data-element="suggestion-person"></select></div>
      <textarea data-element="suggestion-message"></textarea>
      <button data-element="suggestion-attach"></button><input data-element="suggestion-files"/>
      <ul data-element="suggestion-attachments"></ul>
      <p data-element="suggestion-status"></p>
      <button data-element="suggestion-close" data-dismiss data-part="close"></button>
      <button data-element="suggestion-cancel"></button>
      <button data-element="suggestion-send"></button>
    </form>
  </div>
</div>
<div data-element="archive-modal" class="suggestion-modal" hidden>
  <button data-element="archive-close" data-dismiss data-part="close"></button>
  <div data-element="archive-tools"><input data-element="archive-search"/><div data-element="archive-filters"></div><button data-element="archive-clear"></button><p data-element="archive-count"></p><button data-element="archive-compare"></button></div>
  <div data-element="archive-body" class="window-body"></div>
</div>
<div data-element="hypothesis-modal" class="suggestion-modal" hidden>
  <div class="suggestion-box">
    <form data-element="hypothesis-form">
      <button data-element="hypothesis-close" data-dismiss data-part="close"></button>
      <p data-element="hypothesis-branch"></p><p data-element="hypothesis-meaning"></p><p data-element="hypothesis-name"></p>
      <div><select data-element="hypothesis-sender"></select></div>
      <div data-element="hypothesis-sender-other-field"><input data-element="hypothesis-sender-other"/></div>
      <button data-element="hypothesis-change-name" class="change-name" hidden></button>
      <div>
        <select data-element="hypothesis-action">
          <option value="aprovar">Approve</option>
          <option value="ajuste">Correct</option>
        </select>
      </div>
      <label data-element="hypothesis-detail-label"></label>
      <textarea data-element="hypothesis-message"></textarea>
      <p data-element="hypothesis-status"></p>
      <button data-element="hypothesis-cancel"></button>
      <button data-element="hypothesis-send"></button>
    </form>
  </div>
</div>
<div data-element="confirm-modal" class="suggestion-modal" hidden>
  <button data-element="confirm-keep"></button><button data-element="confirm-discard"></button>
</div>
<div data-element="appearance-modal" class="suggestion-modal" hidden>
  <button data-element="appearance-close" data-dismiss></button>
  <div class="window-body">
    <button data-element="theme-device"></button>
    <button data-element="theme-light"></button>
    <button data-element="theme-dark"></button>
    <button data-element="text-size-normal"></button>
    <button data-element="text-size-large"></button>
    <button data-element="text-size-largest"></button>
  </div>
</div>
<div data-element="start-modal" hidden>
  <p data-element="start-text"></p><div data-element="start-viewer"><p data-element="start-viewer-text"></p><button data-element="start-correction"></button></div><input data-element="start-search"/><div data-element="start-list"></div>
  <button data-element="start-dismiss" data-dismiss data-part="close"></button>
</div>
<div data-element="suggestions-modal" class="suggestion-modal" hidden>
  <div data-element="suggestions-head"></div>
  <button data-element="suggestions-close" data-dismiss data-part="close"></button>
  <div data-element="suggestions-tabs"></div>
  <div data-element="suggestions-body" class="window-body"></div>
  <div data-element="suggestions-foot"></div>
</div>
<div data-element="correction-modal" class="suggestion-modal" hidden>
  <div data-element="correction-head"></div>
  <button data-element="correction-close" data-dismiss data-part="close"></button>
  <div data-element="correction-body" class="window-body"></div>
  <div data-element="correction-foot"></div>
</div>
<div data-element="edit-modal" class="suggestion-modal" hidden>
  <div data-element="edit-head"></div>
  <button data-element="edit-close" data-dismiss data-part="close"></button>
  <div data-element="edit-tabs"></div>
  <div data-element="edit-body" class="window-body"></div>
  <div data-element="edit-foot"></div>
</div>
<div data-element="alerts-modal" class="suggestion-modal" hidden>
  <button data-element="alerts-close" data-dismiss data-part="close"></button>
  <div data-element="alerts-body" class="window-body"></div>
</div>
<div data-element="unlink-modal" class="suggestion-modal" hidden>
  <button data-element="unlink-close" data-dismiss data-part="close"></button>
  <div data-element="unlink-body" class="window-body"></div>
  <div data-element="unlink-foot"></div>
</div>
<div data-element="week-summary-modal" class="suggestion-modal" hidden>
  <button data-element="week-summary-close" data-dismiss></button>
  <div data-element="week-summary-body" class="window-body"></div>
</div>
<div data-element="maintenance-modal" class="suggestion-modal" hidden>
  <button data-element="maintenance-close" data-dismiss data-part="close"></button>
  <div data-element="maintenance-tabs"><button data-maintenance="backups"></button><button data-maintenance="failures"></button></div>
  <div data-element="backups-body" class="window-body"></div>
  <div data-element="failures-body" class="window-body" hidden></div>
</div>
<div data-element="history-modal" class="suggestion-modal" hidden>
  <button data-element="history-close" data-dismiss data-part="close"></button>
  <div data-element="history-body" class="window-body"></div>
</div>
<div data-element="start-failure" hidden></div>
<div data-element="people-modal" class="suggestion-modal" hidden></div>
<div data-element="proposal-modal" class="suggestion-modal" hidden>
  <button data-element="proposal-close" data-dismiss></button>
  <div data-element="proposal-picture"></div>
  <span data-element="proposal-mark"></span>
  <div data-element="proposal-body" class="window-body"></div>
  <p data-element="proposal-status"></p>
  <div data-element="proposal-foot"></div>
</div>
<div data-element="photo-modal" class="suggestion-modal" hidden></div>
<div data-element="godparent-modal" class="suggestion-modal" hidden>
  <button data-dismiss data-part="close"></button>
  <div data-element="godparent-body" class="window-body"></div>
</div>
<div data-element="origins-modal" class="suggestion-modal" hidden>
  <div data-element="origins-head"></div>
  <button data-dismiss data-part="close"></button>
  <div data-element="origins-body" class="window-body"></div>
</div>
<div data-element="progress-modal" class="suggestion-modal" hidden>
  <button data-dismiss data-part="close"></button>
  <div data-element="progress-body" class="window-body"></div>
</div>
<div data-element="report-modal" class="suggestion-modal" hidden></div>
<div data-element="questions-modal" class="suggestion-modal" hidden>
  <div data-element="questions-head"></div>
  <button data-element="questions-close" data-dismiss data-part="close"></button>
  <div data-element="questions-tabs"></div>
  <div data-element="questions-body" class="window-body"></div>
  <div data-element="questions-foot"></div>
</div>
<aside data-element="recollection-card" hidden></aside>
<div data-element="recollection-modal" class="suggestion-modal" hidden>
  <button data-element="recollection-close" data-dismiss></button>
  <div data-element="recollection-body" class="window-body"></div>
</div>
<div data-element="book-modal" class="suggestion-modal" hidden>
  <button data-element="book-close" data-dismiss data-part="close"></button>
  <div data-element="book-choices"></div>
  <div data-element="book-tree"></div>
  <p data-element="book-status"></p>
  <p data-element="book-phrase-first"></p>
  <p data-element="book-phrase-second"></p>
  <button data-element="book-again" hidden></button><button data-element="book-create"></button><a data-element="book-save" hidden></a>
</div>
`;
