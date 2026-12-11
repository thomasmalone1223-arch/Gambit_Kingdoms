// Opening explorer, searchable library, study guides and recall practice.
import { Chess } from '../../vendor/chess.js';
import { ChessBoard } from '../board.js';
import { icon } from '../icons.js';
import { escapeHtml as esc, fmtDate, fmtNumber, copyText } from '../utils.js';
import { toast, emptyState } from '../ui.js';
import {
  GUIDES, OPENINGS, META, loadOpenings, searchOpenings, findOpeningByMoves,
  findPositionMatches, nextMovesForLine, familyList, getGuide, getOpeningLines,
  formatMoves, lineLabel, getPracticeStats, recordPractice, isLoaded
} from '../openings.js';

const state = {
  tab: 'explorer',
  explorerGame: null,
  explorerBoard: null,
  libraryQuery: '',
  libraryEco: '',
  libraryFamily: '',
  libraryLimit: 60,
  libraryResults: [],
  detail: null,
  practice: {
    active: false, finished: false, familyId: '', family: '', lineName: '', moves: [],
    side: 'w', game: null, board: null, ply: 0, correct: 0, wrong: 0, lastFeedback: null,
    hintTimer: null
  },
  onlineCache: new Map(),
  onlineState: 'idle',
  dbError: null
};

let rootEl = null;
let contentEl = null;
let appRef = null;
let boards = [];
let timers = [];

const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const trackBoard = (board) => { boards.push(board); return board; };
const destroyBoards = () => { boards.forEach((board) => { try { board.destroy(); } catch { /* ignore */ } }); boards = []; };
const setContent = (html) => { contentEl.innerHTML = html; };

function checkSquareOf(game) {
  const inCheck = game.isCheck ? game.isCheck() : game.inCheck?.();
  if (!inCheck) return null;
  const turn = game.turn();
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece && piece.type === 'k' && piece.color === turn) return piece.square;
    }
  }
  return null;
}

function lastMoveOf(game) {
  const history = game.history({ verbose: true });
  return history.length ? history[history.length - 1] : null;
}

function boardFor(container, game, { interactive = true, onMove = null, orientation = 'white' } = {}) {
  const board = new ChessBoard(container, {
    fen: game.fen(),
    orientation,
    interactive,
    theme: appRef.settings.boardTheme,
    pieceSet: appRef.settings.pieceSet,
    showCoords: appRef.settings.showCoords,
    animation: appRef.settings.animation,
    movesFor: (square) => game.moves({ square, verbose: true }),
    onMove: onMove || (() => {})
  });
  board.setPosition(game.fen(), { lastMove: lastMoveOf(game), checkSquare: checkSquareOf(game), animate: false });
  return trackBoard(board);
}

function syncBoard(board, game, animate = true) {
  board.setPosition(game.fen(), {
    lastMove: lastMoveOf(game),
    checkSquare: checkSquareOf(game),
    animate
  });
}

function guideFor(opening) {
  return opening?.familyId ? getGuide(opening.familyId) : getGuide(opening?.family);
}

function listHtml(items) {
  return `<ul class="op-list">${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
}

function guideSectionsHtml(guide) {
  if (!guide) return '';
  return `
    <div class="op-guide-sections">
      <details class="op-acc" open>
        <summary>${icon('target', { size: 15 })} Objectives</summary>
        <div class="op-acc-body">
          <p><strong>White:</strong> ${esc(guide.objectives.white)}</p>
          <p><strong>Black:</strong> ${esc(guide.objectives.black)}</p>
        </div>
      </details>
      <details class="op-acc" open>
        <summary>${icon('bulb', { size: 15 })} Strategic ideas</summary>
        <div class="op-acc-body">${listHtml(guide.ideas)}</div>
      </details>
      <details class="op-acc">
        <summary>${icon('layers', { size: 15 })} Typical pawn structures</summary>
        <div class="op-acc-body">${listHtml(guide.structures)}</div>
      </details>
      <details class="op-acc">
        <summary>${icon('crosshair', { size: 15 })} Tactical patterns</summary>
        <div class="op-acc-body">${listHtml(guide.tactics)}</div>
      </details>
      <details class="op-acc">
        <summary>${icon('scale', { size: 15 })} Advantages and drawbacks</summary>
        <div class="op-acc-body op-two-col">
          <div><h4 class="op-mini-head">Good for you</h4>${listHtml(guide.advantages)}</div>
          <div><h4 class="op-mini-head">Watch out for</h4>${listHtml(guide.disadvantages)}</div>
        </div>
      </details>
      <details class="op-acc">
        <summary>${icon('alert-triangle', { size: 15 })} Common beginner mistakes</summary>
        <div class="op-acc-body">${listHtml(guide.mistakes)}</div>
      </details>
      <details class="op-acc">
        <summary>${icon('users', { size: 15 })} Recommended plans</summary>
        <div class="op-acc-body op-two-col">
          <div><h4 class="op-mini-head">For White</h4>${listHtml(guide.responses.white)}</div>
          <div><h4 class="op-mini-head">For Black</h4>${listHtml(guide.responses.black)}</div>
        </div>
      </details>
    </div>`;
}

function updateHeroStats() {
  const linesEl = rootEl?.querySelector('#op-stat-lines');
  const guidesEl = rootEl?.querySelector('#op-stat-guides');
  const accuracyEl = rootEl?.querySelector('#op-stat-accuracy');
  if (linesEl) linesEl.textContent = isLoaded() ? fmtNumber(OPENINGS.length) : '—';
  if (guidesEl) guidesEl.textContent = String(Object.keys(GUIDES).length);
  if (accuracyEl) {
    const stats = getPracticeStats(appRef);
    accuracyEl.textContent = stats.accuracy === null ? '—' : `${stats.accuracy}%`;
  }
}

function updateTabs() {
  rootEl?.querySelectorAll('[data-op-tab]').forEach((button) => {
    button.classList.toggle('active', button.dataset.opTab === state.tab);
    button.setAttribute('aria-selected', String(button.dataset.opTab === state.tab));
  });
}

function switchTab(tab) {
  if (state.tab === tab) return;
  if (tab !== 'practice') {
    state.practice.active = false;
    state.practice.finished = false;
    clearTimers();
  }
  state.tab = tab;
  state.detail = null;
  updateTabs();
  destroyBoards();
  clearTimers();
  renderTab();
}

function renderTab() {
  if (!contentEl) return;
  destroyBoards();
  if (state.tab === 'explorer') renderExplorer();
  else if (state.tab === 'library') renderLibrary();
  else if (state.tab === 'guides') renderGuides();
  else renderPractice();
  updateHeroStats();
}

/* ============================================================
   Explorer
   ============================================================ */
function renderExplorer() {
  destroyBoards();
  if (state.dbError) {
    setContent(`<div class="card pad">${emptyState({
      iconName: 'alert-circle',
      title: 'The opening database did not load',
      text: `${esc(state.dbError.message)}. The curated study guides still work.`,
      action: '<button class="btn btn-primary" id="op-retry-db">Try again</button>'
    })}</div>`);
    contentEl.querySelector('#op-retry-db')?.addEventListener('click', retryDatabase);
    return;
  }
  if (!isLoaded()) {
    setContent(`<div class="card pad"><div class="op-loading">${icon('refresh', { size: 18 })} Loading the opening database…</div></div>`);
    return;
  }

  const game = state.explorerGame || new Chess();
  state.explorerGame = game;
  setContent(`
    <div class="op-explorer">
      <div class="op-board-col">
        <div class="op-board-head">
          <div>
            <p class="eyebrow">Explorer</p>
            <h3 id="op-current-name">Starting position</h3>
            <p class="tiny faint" id="op-current-meta">Play any legal move to search the database.</p>
          </div>
          <span class="badge badge-outline" id="op-current-eco">—</span>
        </div>
        <div class="op-board-wrap"><div id="op-explorer-board"></div></div>
        <div class="op-board-tools">
          <button class="btn btn-sm" id="op-undo">${icon('undo', { size: 14 })} Undo</button>
          <button class="btn btn-sm" id="op-reset">${icon('rotate-ccw', { size: 14 })} Reset</button>
          <button class="btn btn-sm" id="op-flip">${icon('flip', { size: 14 })} Flip</button>
          <button class="btn btn-sm" id="op-copy-fen">${icon('copy', { size: 14 })} FEN</button>
        </div>
        <div class="op-line-strip" id="op-line-strip"></div>
      </div>
      <aside class="op-explorer-side">
        <div class="card op-panel" id="op-next-panel"></div>
        <div class="card op-panel" id="op-matches-panel"></div>
        <div class="card op-panel op-online" id="op-online-panel"></div>
      </aside>
    </div>`);

  const board = boardFor(contentEl.querySelector('#op-explorer-board'), game, {
    interactive: true,
    onMove: ({ from, to, promotion }) => {
      try {
        const move = game.move({ from, to, promotion });
        if (!move) return;
        syncBoard(board, game);
        renderExplorerPanels();
      } catch {
        toast('That move is not legal.', 'error');
      }
    }
  });
  state.explorerBoard = board;

  contentEl.querySelector('#op-undo').addEventListener('click', () => {
    if (!game.undo()) return;
    syncBoard(board, game, false);
    renderExplorerPanels();
  });
  contentEl.querySelector('#op-reset').addEventListener('click', () => {
    state.explorerGame = new Chess();
    renderExplorer();
  });
  contentEl.querySelector('#op-flip').addEventListener('click', () => board.flip());
  contentEl.querySelector('#op-copy-fen').addEventListener('click', async () => {
    await copyText(game.fen());
    toast('FEN copied to the clipboard.');
  });

  renderExplorerPanels();
}

function renderExplorerPanels() {
  const game = state.explorerGame;
  if (!game || !contentEl) return;
  const sans = game.history();
  const current = findOpeningByMoves(sans);
  const nextMoves = nextMovesForLine(sans);
  const matches = sans.length ? findPositionMatches(game.fen()) : [];
  const nameEl = contentEl.querySelector('#op-current-name');
  const metaEl = contentEl.querySelector('#op-current-meta');
  const ecoEl = contentEl.querySelector('#op-current-eco');
  if (nameEl) nameEl.textContent = current ? current.opening.name : sans.length ? 'Out of the opening book' : 'Starting position';
  if (metaEl) {
    metaEl.textContent = current
      ? `${current.exact ? 'Book line' : 'Follows the book'} · ${formatMoves(sans)}`
      : sans.length ? 'No named opening line reaches this exact position.' : 'Play any legal move to search the database.';
  }
  if (ecoEl) ecoEl.textContent = current?.opening.eco || '—';

  const strip = contentEl.querySelector('#op-line-strip');
  if (strip) {
    strip.innerHTML = sans.length
      ? sans.map((san, index) => `<button class="op-ply" data-ply="${index + 1}" title="Go to move ${index + 1}">${esc(san)}</button>`).join('')
      : '<span class="tiny faint">No moves played yet.</span>';
    strip.querySelectorAll('[data-ply]').forEach((button) => {
      button.addEventListener('click', () => jumpToPly(Number(button.dataset.ply)));
    });
  }

  const nextPanel = contentEl.querySelector('#op-next-panel');
  if (nextPanel) {
    nextPanel.innerHTML = `
      <div class="op-panel-head">
        <h4>${icon('git-branch', { size: 15 })} Next moves in the database</h4>
        <span class="badge badge-outline">${nextMoves.length} found</span>
      </div>
      ${nextMoves.length ? `<div class="op-next-list">${nextMoves.slice(0, 10).map((move) => `
        <button class="op-next-move" data-san="${esc(move.san)}">
          <span class="op-next-san">${esc(move.san)}</span>
          <span class="op-next-count">${move.count} line${move.count === 1 ? '' : 's'}</span>
        </button>`).join('')}</div>` : `<p class="tiny faint">No database line continues from this position. You can keep playing; the board stays fully legal.</p>`}
      <p class="op-panel-note">Counts are named lines in the offline database, not game popularity.</p>`;
    nextPanel.querySelectorAll('[data-san]').forEach((button) => {
      button.addEventListener('click', () => {
        try {
          game.move(button.dataset.san);
          syncBoard(state.explorerBoard, game);
          renderExplorerPanels();
        } catch { toast('That move is not legal here.', 'error'); }
      });
    });
  }

  const matchesPanel = contentEl.querySelector('#op-matches-panel');
  if (matchesPanel) {
    matchesPanel.innerHTML = `
      <div class="op-panel-head">
        <h4>${icon('layers', { size: 15 })} Lines reaching this position</h4>
        <span class="badge badge-outline">${sans.length ? matches.length : '—'}</span>
      </div>
      ${!sans.length ? '<p class="tiny faint">Play a move to see every named line that reaches the position.</p>' : matches.length ? `<div class="op-match-list">${matches.slice(0, 8).map((match, index) => `
        <button class="op-match" data-match="${index}">
          <span class="op-match-eco">${esc(match.opening.eco)}</span>
          <span class="op-match-name">${esc(match.opening.name)}</span>
          <span class="op-match-ply">${match.ply} ply</span>
        </button>`).join('')}</div>` : '<p class="tiny faint">No named line reaches this exact position.</p>'}
      <p class="op-panel-note">Includes transpositions: different move orders that reach the same position.</p>`;
    matchesPanel.querySelectorAll('[data-match]').forEach((button) => {
      button.addEventListener('click', () => {
        const match = matches[Number(button.dataset.match)];
        if (match) openOpeningDetail(match.opening);
      });
    });
  }

  renderOnlinePanel();
}

function jumpToPly(ply) {
  const game = state.explorerGame;
  if (!game) return;
  const sans = game.history();
  const next = new Chess();
  sans.slice(0, ply).forEach((san) => next.move(san));
  state.explorerGame = next;
  syncBoard(state.explorerBoard, next, false);
  renderExplorerPanels();
}

function renderOnlinePanel() {
  const panel = contentEl?.querySelector('#op-online-panel');
  if (!panel) return;
  const fen = state.explorerGame?.fen();
  const cached = fen ? state.onlineCache.get(fen) : null;
  panel.innerHTML = `
    <div class="op-panel-head">
      <h4>${icon('activity', { size: 15 })} Lichess community data</h4>
      <span class="badge badge-info">Online</span>
    </div>
    <p class="tiny faint">Optional live statistics from the Lichess opening explorer. Needs internet. The offline database above never needs it.</p>
    <div id="op-online-body">${cached ? onlineTableHtml(cached) : ''}</div>
    <button class="btn btn-sm btn-outline" id="op-online-load" style="margin-top:10px">${icon('download', { size: 14 })} ${cached ? 'Refresh statistics' : 'Load statistics'}</button>
    <p class="op-panel-note">Source: <a href="https://lichess.org/analysis" target="_blank" rel="noopener">lichess.org</a> opening explorer. Percentages are computed from the returned game counts.</p>`;
  panel.querySelector('#op-online-load')?.addEventListener('click', () => loadOnlineStats(fen));
}

function onlineTableHtml(data) {
  const total = (data.white || 0) + (data.draws || 0) + (data.black || 0);
  if (!total) return '<p class="tiny faint">No games were returned for this position.</p>';
  const pct = (value, of) => (of ? Math.round((value / of) * 100) : 0);
  return `
    <div class="op-online-total">${fmtNumber(total)} games <span class="faint">· ${fmtNumber(data.white)} White wins · ${fmtNumber(data.draws)} draws · ${fmtNumber(data.black)} Black wins</span></div>
    <div class="op-online-table">
      ${(data.moves || []).slice(0, 6).map((move) => {
        const moveTotal = (move.white || 0) + (move.draws || 0) + (move.black || 0);
        return `<div class="op-online-row">
          <span class="op-online-san">${esc(move.san)}</span>
          <span class="op-online-games">${fmtNumber(moveTotal)}</span>
          <span class="op-wdl" title="White / draw / Black">
            <i style="width:${pct(move.white, moveTotal)}%"></i><i style="width:${pct(move.draws, moveTotal)}%"></i><i style="width:${pct(move.black, moveTotal)}%"></i>
          </span>
          <span class="op-online-pct">${pct(move.white, moveTotal)}/${pct(move.draws, moveTotal)}/${pct(move.black, moveTotal)}</span>
        </div>`;
      }).join('')}
    </div>`;
}

async function loadOnlineStats(fen) {
  const body = contentEl?.querySelector('#op-online-body');
  const button = contentEl?.querySelector('#op-online-load');
  if (!fen || !body) return;
  if (button) button.disabled = true;
  body.innerHTML = '<div class="op-loading">' + icon('refresh', { size: 16 }) + ' Loading live data…</div>';
  try {
    const url = `https://explorer.lichess.ovh/lichess?variant=standard&fen=${encodeURIComponent(fen)}&speeds=blitz,rapid,classical&ratings=1600,1800,2000&topGames=0&recentGames=0`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Lichess returned HTTP ${response.status}`);
    const data = await response.json();
    state.onlineCache.set(fen, data);
    body.innerHTML = onlineTableHtml(data);
    toast('Live Lichess statistics loaded.');
  } catch (error) {
    body.innerHTML = `<p class="op-error">${icon('alert-circle', { size: 15 })} Online data is unavailable. ${esc(error.message)} The offline opening database still works.</p>`;
  } finally {
    if (button) button.disabled = false;
  }
}

async function retryDatabase() {
  state.dbError = null;
  setContent(`<div class="card pad"><div class="op-loading">${icon('refresh', { size: 18 })} Loading the opening database…</div></div>`);
  try {
    await loadOpenings();
    renderTab();
  } catch (error) {
    state.dbError = error;
    renderTab();
  }
}

/* ============================================================
   Library
   ============================================================ */
function renderLibrary() {
  if (state.dbError) {
    setContent(`<div class="card pad">${emptyState({
      iconName: 'alert-circle',
      title: 'The opening database did not load',
      text: `${esc(state.dbError.message)}. You can still study the 17 curated guides.`,
      action: '<button class="btn btn-primary" id="op-retry-db">Try again</button>'
    })}</div>`);
    contentEl.querySelector('#op-retry-db')?.addEventListener('click', retryDatabase);
    return;
  }
  if (!isLoaded()) {
    setContent(`<div class="card pad"><div class="op-loading">${icon('refresh', { size: 18 })} Loading the opening database…</div></div>`);
    return;
  }
  if (state.detail) { renderDetail(); return; }

  const families = familyList();
  setContent(`
    <div class="op-library">
      <div class="card pad op-lib-toolbar">
        <div class="op-lib-search search-field">
          ${icon('search', { size: 15 })}
          <input class="input" id="op-lib-query" type="search" placeholder="Search 3,800+ named lines, variations or ECO codes…" value="${esc(state.libraryQuery)}" aria-label="Search openings">
        </div>
        <select class="select op-lib-eco" id="op-lib-eco" aria-label="Filter by ECO volume">
          <option value="">All ECO</option>
          ${['A', 'B', 'C', 'D', 'E'].map((letter) => `<option value="${letter}" ${state.libraryEco === letter ? 'selected' : ''}>Volume ${letter}</option>`).join('')}
        </select>
        <select class="select op-lib-family" id="op-lib-family" aria-label="Filter by opening family">
          <option value="">All families</option>
          ${families.map((family) => `<option value="${esc(family.id)}" ${state.libraryFamily === family.id ? 'selected' : ''}>${esc(family.family)} (${family.count})</option>`).join('')}
        </select>
        <span class="op-lib-count" id="op-lib-count">—</span>
      </div>
      <div class="op-lib-list" id="op-lib-list"></div>
      <div class="op-lib-more" id="op-lib-more"></div>
    </div>`);

  const query = contentEl.querySelector('#op-lib-query');
  query.addEventListener('input', () => {
    state.libraryQuery = query.value;
    state.libraryLimit = 60;
    renderLibraryList();
  });
  contentEl.querySelector('#op-lib-eco').addEventListener('change', (event) => {
    state.libraryEco = event.target.value;
    state.libraryLimit = 60;
    renderLibraryList();
  });
  contentEl.querySelector('#op-lib-family').addEventListener('change', (event) => {
    state.libraryFamily = event.target.value;
    state.libraryLimit = 60;
    renderLibraryList();
  });
  renderLibraryList();
}

function renderLibraryList() {
  const list = contentEl?.querySelector('#op-lib-list');
  if (!list) return;
  const { total, items } = searchOpenings(state.libraryQuery, {
    limit: state.libraryLimit,
    eco: state.libraryEco,
    familyId: state.libraryFamily
  });
  state.libraryResults = items;
  const count = contentEl.querySelector('#op-lib-count');
  if (count) count.textContent = `${fmtNumber(total)} line${total === 1 ? '' : 's'}`;
  if (!items.length) {
    list.innerHTML = emptyState({
      iconName: 'search',
      title: 'No opening found',
      text: 'Try a different name, a shorter search, or clear the filters.'
    });
  } else {
    list.innerHTML = items.map((opening, index) => `
      <button class="op-lib-row" data-i="${index}">
        <span class="op-lib-eco">${esc(opening.eco)}</span>
        <span class="op-lib-main">
          <span class="op-lib-name">${esc(opening.name)}</span>
          <span class="op-lib-family">${esc(opening.family)}${opening.familyId ? ' · study guide' : ''}</span>
        </span>
        <span class="op-lib-moves">${esc(formatMoves(opening.moves))}</span>
        <span class="op-lib-arrow">${icon('chevron-right', { size: 15 })}</span>
      </button>`).join('');
    list.querySelectorAll('[data-i]').forEach((row) => {
      row.addEventListener('click', () => {
        const opening = state.libraryResults[Number(row.dataset.i)];
        if (opening) openOpeningDetail(opening);
      });
    });
  }
  const more = contentEl.querySelector('#op-lib-more');
  if (more) {
    more.innerHTML = total > items.length
      ? `<button class="btn btn-outline" id="op-lib-load-more">Load more lines <span class="faint">(${fmtNumber(total - items.length)} left)</span></button>`
      : '';
    more.querySelector('#op-lib-load-more')?.addEventListener('click', () => {
      state.libraryLimit += 60;
      renderLibraryList();
    });
  }
}

function openOpeningDetail(opening) {
  state.detail = { type: 'opening', opening, ply: 0 };
  state.tab = 'library';
  updateTabs();
  renderTab();
}

function openGuideDetail(guide) {
  state.detail = { type: 'guide', guide, ply: 0 };
  state.tab = 'guides';
  updateTabs();
  renderTab();
}

function openVariationDetail(guide, variation) {
  state.detail = { type: 'variation', guide, variation, ply: 0 };
  state.tab = 'guides';
  updateTabs();
  renderTab();
}

function detailModel() {
  const detail = state.detail;
  if (!detail) return null;
  if (detail.type === 'opening') {
    const opening = detail.opening;
    return {
      type: 'opening',
      title: opening.name,
      eco: opening.eco,
      family: opening.family,
      familyId: opening.familyId,
      moves: opening.moves,
      guide: guideFor(opening),
      opening,
      variations: guideFor(opening)?.variations || []
    };
  }
  if (detail.type === 'variation') {
    return {
      type: 'variation',
      title: `${detail.guide.family}: ${detail.variation.name}`,
      eco: detail.guide.eco,
      family: detail.guide.family,
      familyId: detail.guide.id,
      moves: detail.variation.moves,
      guide: detail.guide,
      opening: null,
      variations: []
    };
  }
  return {
    type: 'guide',
    title: detail.guide.family,
    eco: detail.guide.eco,
    family: detail.guide.family,
    familyId: detail.guide.id,
    moves: detail.guide.mainLine,
    guide: detail.guide,
    opening: null,
    variations: detail.guide.variations || []
  };
}

function renderDetail() {
  destroyBoards();
  const model = detailModel();
  if (!model) { renderTab(); return; }
  const ply = Math.max(0, Math.min(state.detail.ply || 0, model.moves.length));
  state.detail.ply = ply;
  const game = new Chess();
  model.moves.slice(0, ply).forEach((san) => { try { game.move(san); } catch { /* validated data */ } });
  const guide = model.guide;
  const familyLines = model.opening?.familyId
    ? getOpeningLines(model.opening.familyId, { limit: 7, minMoves: 4 }).filter((line) => line.name !== model.opening.name)
    : [];

  setContent(`
    <div class="op-detail">
      <div class="op-detail-top">
        <button class="btn btn-ghost btn-sm" id="op-detail-back">${icon('arrow-left', { size: 15 })} Back to ${state.tab === 'guides' ? 'guides' : 'library'}</button>
        <div class="op-detail-heading">
          <div class="row" style="gap:8px">
            <span class="badge badge-gold">${esc(model.eco)}</span>
            <span class="badge badge-outline">${esc(model.family)}</span>
            ${guide ? '<span class="badge badge-accent">Curated guide</span>' : ''}
          </div>
          <h2>${esc(model.title)}</h2>
          ${guide ? `<p class="muted small">${esc(guide.summary)}</p>` : '<p class="muted small">A named line from the offline opening database.</p>'}
        </div>
      </div>
      <div class="op-detail-grid">
        <div class="op-detail-left">
          <div class="card pad op-detail-board-card">
            <div class="op-board-wrap"><div id="op-detail-board"></div></div>
            <div class="op-detail-controls">
              <button class="btn btn-sm" id="op-detail-start" title="Start position">${icon('chevrons-left', { size: 14 })}</button>
              <button class="btn btn-sm" id="op-detail-prev" title="Previous move">${icon('chevron-left', { size: 14 })}</button>
              <span class="op-detail-ply">${ply} / ${model.moves.length}</span>
              <button class="btn btn-sm" id="op-detail-next" title="Next move">${icon('chevron-right', { size: 14 })}</button>
              <button class="btn btn-sm" id="op-detail-end" title="Final position">${icon('chevrons-right', { size: 14 })}</button>
              <button class="btn btn-sm" id="op-detail-flip" title="Flip board">${icon('flip', { size: 14 })}</button>
            </div>
            <div class="op-detail-moves" id="op-detail-moves">
              ${model.moves.map((san, index) => `<button class="op-detail-move ${index + 1 === ply ? 'current' : ''}" data-ply="${index + 1}">${index % 2 === 0 ? `<span class="op-move-no">${index / 2 + 1}.</span>` : '<span class="op-move-no"></span>'}<span>${esc(san)}</span></button>`).join('')}
            </div>
            <div class="op-detail-actions">
              <button class="btn btn-primary btn-sm" id="op-detail-explore">${icon('compass', { size: 14 })} Explore from here</button>
              ${model.familyId ? `<button class="btn btn-sm" id="op-detail-practice">${icon('target', { size: 14 })} Practise</button>` : ''}
              <button class="btn btn-sm" id="op-detail-copy">${icon('copy', { size: 14 })} Copy moves</button>
            </div>
          </div>
          ${guide ? `<div class="card pad op-detail-summary">
            <div class="op-panel-head"><h4>${icon('book-open', { size: 15 })} Opening character</h4><span class="badge badge-outline">${esc(guide.character)}</span></div>
            <p class="small muted">${esc(guide.summary)}</p>
          </div>` : ''}
        </div>
        <div class="op-detail-right">
          ${guide ? `<div class="card pad"><div class="op-panel-head"><h4>${icon('graduation-cap', { size: 15 })} Study notes</h4></div>${guideSectionsHtml(guide)}</div>` : `<div class="card pad"><div class="op-panel-head"><h4>${icon('info', { size: 15 })} Database line</h4></div><p class="small muted">This family has no curated study guide yet. The move sequence above is from the CC0 opening database. Use the explorer to see every named continuation.</p></div>`}
          ${model.variations.length ? `<div class="card pad"><div class="op-panel-head"><h4>${icon('git-branch', { size: 15 })} Alternative variations</h4></div><div class="op-var-list">${model.variations.map((variation, index) => `
            <div class="op-var">
              <div class="op-var-head"><strong>${esc(variation.name)}</strong><span class="tiny faint">${variation.moves.length} ply</span></div>
              <p class="tiny muted">${esc(variation.note)}</p>
              <div class="op-var-moves">${esc(formatMoves(variation.moves))}</div>
              <div class="row" style="gap:6px;margin-top:8px">
                <button class="btn btn-sm btn-outline" data-var-view="${index}">View line</button>
                <button class="btn btn-sm btn-ghost" data-var-practice="${index}">Practise</button>
              </div>
            </div>`).join('')}</div></div>` : ''}
          ${familyLines.length ? `<div class="card pad"><div class="op-panel-head"><h4>${icon('layers', { size: 15 })} More lines in this family</h4></div><div class="op-family-lines">${familyLines.map((line, index) => `<button class="op-family-line" data-family-line="${index}"><span class="op-eco">${esc(line.eco)}</span><span>${esc(line.variation === 'Main line' ? line.name : line.variation)}</span><span class="faint tiny">${line.moves.length} ply</span></button>`).join('')}</div></div>` : ''}
        </div>
      </div>
    </div>`);

  const board = boardFor(contentEl.querySelector('#op-detail-board'), game, { interactive: false });
  const setPly = (nextPly) => {
    state.detail.ply = Math.max(0, Math.min(nextPly, model.moves.length));
    renderDetail();
  };
  contentEl.querySelector('#op-detail-back').addEventListener('click', () => {
    state.detail = null;
    renderTab();
  });
  contentEl.querySelector('#op-detail-start').addEventListener('click', () => setPly(0));
  contentEl.querySelector('#op-detail-prev').addEventListener('click', () => setPly(ply - 1));
  contentEl.querySelector('#op-detail-next').addEventListener('click', () => setPly(ply + 1));
  contentEl.querySelector('#op-detail-end').addEventListener('click', () => setPly(model.moves.length));
  contentEl.querySelector('#op-detail-flip').addEventListener('click', () => board.flip());
  contentEl.querySelectorAll('[data-ply]').forEach((button) => {
    button.addEventListener('click', () => setPly(Number(button.dataset.ply)));
  });
  contentEl.querySelector('#op-detail-explore').addEventListener('click', () => {
    loadLineIntoExplorer(model.moves.slice(0, ply));
  });
  contentEl.querySelector('#op-detail-practice')?.addEventListener('click', () => {
    openPracticeFor(model.familyId, model.title, model.moves);
  });
  contentEl.querySelector('#op-detail-copy').addEventListener('click', async () => {
    await copyText(model.opening?.pgn || formatMoves(model.moves));
    toast('Move sequence copied.');
  });
  contentEl.querySelectorAll('[data-var-view]').forEach((button) => {
    button.addEventListener('click', () => {
      const variation = model.variations[Number(button.dataset.varView)];
      if (variation) openVariationDetail(guide, variation);
    });
  });
  contentEl.querySelectorAll('[data-var-practice]').forEach((button) => {
    button.addEventListener('click', () => {
      const variation = model.variations[Number(button.dataset.varPractice)];
      if (variation) openPracticeFor(model.familyId, variation.name, variation.moves);
    });
  });
  contentEl.querySelectorAll('[data-family-line]').forEach((button) => {
    button.addEventListener('click', () => {
      const line = familyLines[Number(button.dataset.familyLine)];
      if (line) openOpeningDetail(line);
    });
  });
}

/* ============================================================
   Study guides
   ============================================================ */
function renderGuides() {
  if (state.detail) { renderDetail(); return; }
  const families = familyList();
  setContent(`
    <div class="op-guides">
      <div class="op-guides-intro">
        <div>
          <p class="eyebrow">Curated study notes</p>
          <h2>Seventeen openings, explained properly.</h2>
          <p class="muted small">Objectives, plans, pawn structures, tactical motifs, drawbacks and beginner mistakes. Every line is checked by chess.js.</p>
        </div>
        <span class="badge badge-accent">${families.length} guides</span>
      </div>
      <div class="op-guide-grid">
        ${families.map((family) => `
          <button class="op-guide-card card card-hover" data-guide="${esc(family.id)}">
            <div class="op-guide-card-top">
              <span class="op-guide-icon">${icon('book-open', { size: 19 })}</span>
              <span class="badge badge-gold">${esc(family.eco)}</span>
            </div>
            <h3>${esc(family.family)}</h3>
            <p>${esc(family.guide.summary)}</p>
            <div class="op-guide-card-foot">
              <span class="tiny faint">${family.count} database lines</span>
              <span class="op-guide-link">Study ${icon('arrow-right', { size: 13 })}</span>
            </div>
          </button>`).join('')}
      </div>
    </div>`);
  contentEl.querySelectorAll('[data-guide]').forEach((card) => {
    card.addEventListener('click', () => {
      const guide = getGuide(card.dataset.guide);
      if (guide) openGuideDetail(guide);
    });
  });
}

/* ============================================================
   Practice
   ============================================================ */
function practiceLinesFor(familyId) {
  const guide = getGuide(familyId);
  const lines = [];
  if (guide) {
    lines.push({ name: `Main line · ${guide.mainLineName}`, moves: guide.mainLine, source: 'Guide' });
    for (const variation of guide.variations || []) {
      lines.push({ name: variation.name, moves: variation.moves, source: 'Guide' });
    }
  }
  if (isLoaded()) {
    for (const opening of getOpeningLines(familyId, { limit: 10, minMoves: 6 })) {
      lines.push({
        name: opening.variation === 'Main line' ? opening.name : opening.variation,
        moves: opening.moves,
        source: 'Database',
        eco: opening.eco
      });
    }
  }
  const seen = new Set();
  return lines.filter((line) => {
    if (!line.moves || line.moves.length < 2) return false;
    const key = line.moves.join(' ');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function openPracticeFor(familyId, lineName, moves) {
  state.practiceSetup = { familyId, lineName, moves: [...moves] };
  state.detail = null;
  state.tab = 'practice';
  updateTabs();
  renderTab();
}

function renderPractice() {
  if (state.practice.active || (state.practice.finished && state.practice.game)) { renderPracticeSession(); return; }
  destroyBoards();
  clearTimers();
  state.practice.finished = false;
  if (state.practiceSetup) {
    const setup = state.practiceSetup;
    state.practiceSetup = null;
    const guide = getGuide(setup.familyId);
    const lines = practiceLinesFor(setup.familyId);
    let line = lines.find((item) => item.moves.join(' ') === setup.moves.join(' '));
    if (!line) line = { name: setup.lineName, moves: setup.moves, source: 'Custom' };
    const started = startPractice({
      familyId: setup.familyId,
      family: guide?.family || setup.familyId,
      lineName: line.name,
      moves: line.moves,
      side: state.practiceForm?.side || 'w'
    });
    if (started) return;
    state.practiceSetup = null;
  }

  const families = familyList();
  const form = state.practiceForm || { familyId: families[0]?.id || '', lineIndex: 0, side: 'w' };
  if (!families.some((family) => family.id === form.familyId)) form.familyId = families[0]?.id || '';
  const lines = practiceLinesFor(form.familyId);
  if (form.lineIndex >= lines.length) form.lineIndex = 0;
  state.practiceForm = form;
  const stats = getPracticeStats(appRef);

  setContent(`
    <div class="op-practice">
      <div class="op-practice-grid">
        <div class="card pad op-practice-setup">
          <p class="eyebrow">Recall training</p>
          <h2>Practise your openings</h2>
          <p class="muted small">Choose a line and a side. The moves are hidden while you recall them. You get feedback after every move.</p>
          <div class="field" style="margin-top:18px">
            <label for="op-practice-family">Opening family</label>
            <select class="select" id="op-practice-family">
              ${families.map((family) => `<option value="${esc(family.id)}" ${family.id === form.familyId ? 'selected' : ''}>${esc(family.family)}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="margin-top:12px">
            <label for="op-practice-line">Line</label>
            <select class="select" id="op-practice-line">
              ${lines.map((line, index) => `<option value="${index}" ${index === form.lineIndex ? 'selected' : ''}>${esc(line.name)} · ${line.source}${line.eco ? ` · ${line.eco}` : ''}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="margin-top:12px">
            <span class="label">Play as</span>
            <div class="segmented" id="op-practice-side">
              <button type="button" data-side="w" class="${form.side === 'w' ? 'active' : ''}">${icon('circle', { size: 12 })} White</button>
              <button type="button" data-side="b" class="${form.side === 'b' ? 'active' : ''}">${icon('dot', { size: 12 })} Black</button>
            </div>
          </div>
          <button class="btn btn-primary btn-lg btn-block" id="op-practice-start" style="margin-top:20px">${icon('play', { size: 16 })} Start practice</button>
          <p class="tiny faint" style="margin-top:10px">Accuracy = correct book moves ÷ attempted moves. Progress is saved in this browser.</p>
        </div>
        <div class="card pad op-practice-stats">
          <div class="op-panel-head"><h4>${icon('chart', { size: 15 })} Your opening accuracy</h4><span class="badge badge-outline">${stats.attempts} sessions</span></div>
          <div class="op-practice-big">${stats.accuracy === null ? '—' : `${stats.accuracy}%`}</div>
          <p class="tiny faint">Across ${stats.total} attempted book moves.</p>
                      ${stats.entries.length ? `<div class="table-wrap" style="margin-top:14px"><table class="table"><thead><tr><th>Line</th><th>Side</th><th class="num">Accuracy</th><th class="num">Tries</th><th class="num">Last</th></tr></thead><tbody>
            ${stats.entries.slice(0, 8).map((entry) => `<tr><td><strong>${esc(entry.family || '')}</strong><br><span class="tiny faint">${esc(entry.lineName || '')}</span></td><td>${entry.side === 'b' ? 'Black' : 'White'}</td><td class="num">${entry.accuracy}%</td><td class="num">${entry.attempts}</td><td class="num tiny faint">${entry.lastAt ? fmtDate(entry.lastAt) : '—'}</td></tr>`).join('')}
          </tbody></table></div>` : `<div class="op-practice-empty">${icon('target', { size: 22 })}<p>No practice sessions yet. Start with a main line you already know.</p></div>`}
        </div>
      </div>
    </div>`);

  const familySelect = contentEl.querySelector('#op-practice-family');
  const lineSelect = contentEl.querySelector('#op-practice-line');
  familySelect.addEventListener('change', () => {
    form.familyId = familySelect.value;
    form.lineIndex = 0;
    renderPractice();
  });
  lineSelect.addEventListener('change', () => { form.lineIndex = Number(lineSelect.value); });
  contentEl.querySelectorAll('#op-practice-side [data-side]').forEach((button) => {
    button.addEventListener('click', () => {
      form.side = button.dataset.side;
      contentEl.querySelectorAll('#op-practice-side [data-side]').forEach((item) => item.classList.toggle('active', item === button));
    });
  });
  contentEl.querySelector('#op-practice-start').addEventListener('click', () => {
    const selected = lines[Number(lineSelect.value)] || lines[0];
    if (!selected) { toast('Choose a line first.', 'warn'); return; }
    startPractice({ familyId: form.familyId, family: getGuide(form.familyId)?.family || form.familyId, lineName: selected.name, moves: selected.moves, side: form.side });
  });
}

function startPractice({ familyId, family, lineName, moves, side }) {
  if (!moves || moves.length < 2) { toast('This line is too short to practise.', 'warn'); return false; }
  const check = new Chess();
  for (const san of moves) {
    try { check.move(san); } catch { toast('This practice line is not valid.', 'error'); return false; }
  }
  destroyBoards();
  clearTimers();
  state.practice = {
    active: true, finished: false, familyId, family, lineName, moves: [...moves], side,
    game: new Chess(), board: null, ply: 0, correct: 0, wrong: 0, lastFeedback: null,
    locked: false, recorded: false, accuracy: null
  };
  renderPracticeSession();
  return true;
}

function renderPracticeSession() {
  const p = state.practice;
  if (!p.game || !p.moves?.length) { renderPractice(); return; }
  destroyBoards();
  clearTimers();
  const total = p.correct + p.wrong;
  const accuracy = total ? Math.round((p.correct / total) * 100) : null;
  setContent(`
    <div class="op-practice-session">
      <div class="op-session-head">
        <div>
          <p class="eyebrow">Recall practice</p>
          <h2>${esc(p.family)}</h2>
          <p class="tiny faint">${esc(p.lineName)} · playing ${p.side === 'w' ? 'White' : 'Black'}</p>
        </div>
        <div class="row">
          <span class="badge badge-outline">${p.ply} / ${p.moves.length} ply</span>
          <button class="btn btn-sm btn-ghost" id="op-practice-exit">${icon('x', { size: 14 })} End session</button>
        </div>
      </div>
      <div class="op-session-grid">
        <div class="op-session-board">
          <div class="op-board-wrap"><div id="op-practice-board"></div></div>
          <div class="op-session-tools">
            <button class="btn btn-sm" id="op-practice-hint">${icon('bulb', { size: 14 })} Hint</button>
            <button class="btn btn-sm" id="op-practice-restart">${icon('rotate-ccw', { size: 14 })} Restart</button>
            <button class="btn btn-sm" id="op-practice-flip">${icon('flip', { size: 14 })} Flip</button>
          </div>
        </div>
        <aside class="op-session-side">
          <div class="card pad op-session-progress">
            <div class="op-panel-head"><h4>${icon('target', { size: 15 })} Session</h4><span class="badge badge-outline" id="op-practice-accuracy">${accuracy === null ? '—' : `${accuracy}%`}</span></div>
            <div class="progress" style="margin:10px 0 8px"><span id="op-practice-progress" style="width:${Math.round((p.ply / p.moves.length) * 100)}%"></span></div>
            <div class="row-between tiny faint"><span id="op-practice-progress-text">Move ${Math.min(p.ply + 1, p.moves.length)} of ${p.moves.length}</span><span id="op-practice-counts">${p.correct} correct · ${p.wrong} wrong</span></div>
          </div>
          <div class="card pad op-session-feedback" id="op-practice-feedback"></div>
          ${p.finished ? `<div class="card pad op-session-result">
            <div class="op-result-score">${p.accuracy ?? 0}%</div>
            <p class="small muted">${p.correct} correct, ${p.wrong} wrong. ${p.accuracy === 100 ? 'Perfect recall.' : 'Review the line and try again.'}</p>
            <div class="row" style="margin-top:12px">
              <button class="btn btn-primary btn-sm" id="op-practice-again">${icon('refresh', { size: 14 })} Practise again</button>
              <button class="btn btn-sm" id="op-practice-new">${icon('book', { size: 14 })} Choose another line</button>
            </div>
            <div class="op-result-line">${esc(formatMoves(p.moves))}</div>
          </div>` : `<div class="card pad op-session-note">
            <div class="op-panel-head"><h4>${icon('info', { size: 15 })} How it works</h4></div>
            <p class="tiny muted">Play the book move for your side. A wrong move is shown and corrected, then the line continues. The move list stays hidden until the end.</p>
          </div>`}
        </aside>
      </div>
    </div>`);

  const board = boardFor(contentEl.querySelector('#op-practice-board'), p.game, {
    interactive: false,
    orientation: p.side === 'b' ? 'black' : 'white',
    onMove: handlePracticeMove
  });
  p.board = board;
  updatePracticeUI();

  contentEl.querySelector('#op-practice-exit').addEventListener('click', () => {
    p.active = false;
    p.finished = false;
    clearTimers();
    renderPractice();
  });
  contentEl.querySelector('#op-practice-restart').addEventListener('click', () => {
    startPractice({ familyId: p.familyId, family: p.family, lineName: p.lineName, moves: p.moves, side: p.side });
  });
  contentEl.querySelector('#op-practice-flip').addEventListener('click', () => board.flip());
  contentEl.querySelector('#op-practice-hint')?.addEventListener('click', () => {
    if (!p.active || p.finished || p.locked || p.game.turn() !== p.side) return;
    const expected = p.moves[p.ply];
    const move = p.game.moves({ verbose: true }).find((item) => item.san === expected);
    if (!move) return;
    board.coachHint([move.from]);
    toast(`The next book move starts on ${move.from}.`, 'info');
    later(() => board.clearHints(), 2600);
  });
  contentEl.querySelector('#op-practice-again')?.addEventListener('click', () => {
    startPractice({ familyId: p.familyId, family: p.family, lineName: p.lineName, moves: p.moves, side: p.side });
  });
  contentEl.querySelector('#op-practice-new')?.addEventListener('click', () => {
    p.active = false;
    p.finished = false;
    renderPractice();
  });

  if (!p.finished) {
    if (p.game.turn() !== p.side) later(playPracticeOpponent, 600);
    else board.setInteractive(true);
  }
}

function updatePracticeUI() {
  const p = state.practice;
  if (!p.board || !contentEl) return;
  const total = p.correct + p.wrong;
  const accuracy = total ? Math.round((p.correct / total) * 100) : null;
  const accuracyEl = contentEl.querySelector('#op-practice-accuracy');
  const progressEl = contentEl.querySelector('#op-practice-progress');
  const progressText = contentEl.querySelector('#op-practice-progress-text');
  const countsEl = contentEl.querySelector('#op-practice-counts');
  const feedback = contentEl.querySelector('#op-practice-feedback');
  if (accuracyEl) accuracyEl.textContent = accuracy === null ? '—' : `${accuracy}%`;
  if (progressEl) progressEl.style.width = `${Math.round((p.ply / p.moves.length) * 100)}%`;
  if (progressText) progressText.textContent = p.finished ? 'Line complete' : `Move ${Math.min(p.ply + 1, p.moves.length)} of ${p.moves.length}`;
  if (countsEl) countsEl.textContent = `${p.correct} correct · ${p.wrong} wrong`;
  if (feedback) {
    if (p.lastFeedback) {
      feedback.innerHTML = `<div class="op-feedback ${p.lastFeedback.type}">${icon(p.lastFeedback.type === 'good' ? 'check-circle' : 'alert-circle', { size: 17 })}<div>${esc(p.lastFeedback.text)}</div></div>`;
    } else {
      feedback.innerHTML = `<div class="op-feedback neutral">${icon('mouse-pointer', { size: 17 })}<div>${p.game.turn() === p.side ? 'Your move. Play the book move from memory.' : 'Your opponent is playing the book line…'}</div></div>`;
    }
  }
  p.board.setInteractive(Boolean(p.active && !p.finished && !p.locked && p.game.turn() === p.side));
}

function handlePracticeMove({ from, to, promotion }) {
  const p = state.practice;
  if (!p.active || p.finished || p.locked || p.game.turn() !== p.side) return;
  const expected = p.moves[p.ply];
  if (!expected) { finishPractice(); return; }
  let move;
  try {
    const clone = new Chess(p.game.fen());
    move = clone.move({ from, to, promotion });
  } catch { return; }
  if (!move) return;
  p.locked = true;
  if (move.san === expected) {
    p.game.move({ from, to, promotion });
    p.ply += 1;
    p.correct += 1;
    p.lastFeedback = { type: 'good', text: `Correct. ${expected} is the book move.` };
    syncBoard(p.board, p.game);
    updatePracticeUI();
    if (p.ply >= p.moves.length) { finishPractice(); return; }
    if (p.game.turn() !== p.side) later(playPracticeOpponent, 450);
    else { p.locked = false; updatePracticeUI(); }
  } else {
    p.wrong += 1;
    p.lastFeedback = { type: 'bad', text: `${move.san} is not the book move. The line continues with ${expected}.` };
    updatePracticeUI();
    later(() => {
      if (!p.active || p.finished) return;
      try { p.game.move(expected); } catch { finishPractice(); return; }
      p.ply += 1;
      syncBoard(p.board, p.game);
      if (p.ply >= p.moves.length) { finishPractice(); return; }
      if (p.game.turn() !== p.side) later(playPracticeOpponent, 450);
      else { p.locked = false; updatePracticeUI(); }
    }, 1200);
  }
}

function playPracticeOpponent() {
  const p = state.practice;
  if (!p.active || p.finished) return;
  if (p.ply >= p.moves.length) { finishPractice(); return; }
  const expected = p.moves[p.ply];
  if (!expected) { finishPractice(); return; }
  try { p.game.move(expected); } catch { finishPractice(); return; }
  p.ply += 1;
  syncBoard(p.board, p.game);
  if (p.ply >= p.moves.length) { finishPractice(); return; }
  if (p.game.turn() !== p.side) later(playPracticeOpponent, 450);
  else { p.locked = false; updatePracticeUI(); }
}

function finishPractice() {
  const p = state.practice;
  if (p.finished) return;
  p.finished = true;
  p.active = false;
  p.locked = true;
  const total = p.correct + p.wrong;
  p.accuracy = total ? Math.round((p.correct / total) * 100) : 0;
  if (!p.recorded) {
    p.recorded = true;
    recordPractice(appRef, {
      familyId: p.familyId, family: p.family, lineName: p.lineName, side: p.side,
      correct: p.correct, total, completed: true
    });
  }
  updateHeroStats();
  renderPracticeSession();
}

function loadLineIntoExplorer(moves) {
  const game = new Chess();
  for (const san of moves) { try { game.move(san); } catch { break; } }
  state.explorerGame = game;
  state.detail = null;
  state.tab = 'explorer';
  updateTabs();
  renderTab();
}

/* ============================================================
   View lifecycle
   ============================================================ */
function shellHtml() {
  return `
    <div class="op-view">
      <section class="op-hero card">
        <div class="op-hero-copy">
          <p class="eyebrow">Opening studio</p>
          <h2 class="display">Build an opening repertoire you understand.</h2>
          <p class="lead">Explore thousands of named lines, study 17 major openings, and practise recall move by move.</p>
          <div class="op-hero-stats">
            <div><strong id="op-stat-lines">—</strong><span>named lines</span></div>
            <div><strong id="op-stat-guides">17</strong><span>study guides</span></div>
            <div><strong id="op-stat-accuracy">—</strong><span>practice accuracy</span></div>
          </div>
        </div>
        <div class="op-hero-art" aria-hidden="true">
          <div class="op-art-board">
            ${['wN', 'bP', 'wB', 'bK', 'wP', 'bN', 'wQ', 'bB', 'bR', 'wK', 'bQ', 'wR', 'wB', 'bP', 'wN', 'bR'].map((piece, index) => `<span class="${(Math.floor(index / 4) + index) % 2 === 0 ? 'light' : 'dark'}"><img src="assets/pieces/cburnett/${piece}.svg" alt=""></span>`).join('')}
          </div>
        </div>
      </section>
      <div class="op-tabbar">
        <div class="segmented op-tabs" role="tablist" aria-label="Opening sections">
          <button type="button" role="tab" data-op-tab="explorer" class="active">${icon('compass', { size: 14 })} Explorer</button>
          <button type="button" role="tab" data-op-tab="library">${icon('library', { size: 14 })} Library</button>
          <button type="button" role="tab" data-op-tab="guides">${icon('book-open', { size: 14 })} Study guides</button>
          <button type="button" role="tab" data-op-tab="practice">${icon('target', { size: 14 })} Practice</button>
        </div>
        <span class="op-source">Opening names: lichess-org/chess-openings · CC0</span>
      </div>
      <div id="op-content"></div>
    </div>`;
}

export default {
  async render(root, app) {
    rootEl = root;
    appRef = app;
    state.dbError = null;
    state.detail = null;
    state.practiceSetup = null;
    state.practice.active = false;
    state.practice.finished = false;
    state.practice.game = null;
    state.practice.board = null;
    root.innerHTML = shellHtml();
    contentEl = root.querySelector('#op-content');
    root.querySelectorAll('[data-op-tab]').forEach((button) => {
      button.addEventListener('click', () => switchTab(button.dataset.opTab));
    });
    updateTabs();
    updateHeroStats();
    setContent(`<div class="card pad"><div class="op-loading">${icon('refresh', { size: 18 })} Loading the opening database…</div></div>`);
    try {
      await loadOpenings();
    } catch (error) {
      state.dbError = error;
    }
    if (!root.isConnected) return;
    updateHeroStats();
    renderTab();
  },
  destroy() {
    destroyBoards();
    clearTimers();
    state.practice.active = false;
    state.practice.finished = false;
    state.practice.game = null;
    state.practice.board = null;
    state.detail = null;
    rootEl = null;
    contentEl = null;
    appRef = null;
  }
};

