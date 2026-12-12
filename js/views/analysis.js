// Game analysis view: saved games, PGN import, engine report and interactive review.
import { Chess } from '../../vendor/chess.js';
import { ChessBoard, createMiniBoard } from '../board.js';
import { icon } from '../icons.js';
import { openModal, toast, emptyState } from '../ui.js';
import {
  clamp, copyText, escapeHtml, fmtDate, movesLabel, pickTextFile, parseUci
} from '../utils.js';
import {
  PRESETS, CLASS_META, METHOD_NOTE,
  parsePgnGames, loadSavedGame, analysePositions, buildReport,
  analyseFenPosition, recogniseOpening, validateFen, formatScore, winProbability,
  saveAnalysis
} from '../game-analysis.js';
import { evaluateAchievements } from '../achievements.js';

const esc = escapeHtml;

const EXAMPLE_PGN = `[Event "Opera Game"]
[Site "Paris FRA"]
[Date "1858.??.??"]
[White "Paul Morphy"]
[Black "Duke Karl / Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7
8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7
14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`;

let appRef = null;
let rootEl = null;
let board = null;
let positionBoard = null;
let miniBoards = [];
let compareBoards = [];
let keyHandler = null;
let destroyed = false;
let importedGames = [];
let viewState = freshState();

function freshState() {
  return {
    mode: 'landing',
    game: null,
    report: null,
    ply: 0,
    orientation: 'white',
    preset: 'standard',
    analysing: false,
    controller: null,
    progress: null,
    inspectPly: null,
    tab: 'summary',
    error: null,
    positionFen: '',
    positionPreset: 'standard',
    positionLoading: false,
    positionError: null,
    positionResult: null,
    positionOrientation: 'white',
    positionToken: null,
    graphX: null
  };
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function q(selector) { return rootEl?.querySelector(selector) || null; }
function qa(selector) { return rootEl ? Array.from(rootEl.querySelectorAll(selector)) : []; }

function reportMoves(report) {
  return report?.moveReports || report?.moves || [];
}

function getMoveReport(ply) {
  return reportMoves(viewState.report).find((move) => move.ply === ply) || null;
}

function getPlayerSummary(report, color) {
  const key = color === 'w' ? 'white' : 'black';
  const summary = report?.summary?.[key];
  if (summary) return summary;
  return {
    accuracy: report?.accuracy?.[color] ?? null,
    acpl: report?.acpl?.[color] ?? null,
    counts: report?.counts?.[color] || {},
    moves: report?.assessed?.[color] || 0,
    bestMoves: report?.bestMoves?.[color] || 0
  };
}

function accuracyText(value) {
  return Number.isFinite(value) ? `${value}%` : '—';
}

function displayDate(value) {
  if (!value) return '';
  if (/^\d{4}\.\d{2}\.\d{2}$/.test(value)) return value.replace(/\./g, '-');
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : fmtDate(date);
}

function resultText(result) {
  return { '1-0': '1–0', '0-1': '0–1', '1/2-1/2': '½–½', '*': 'Unfinished' }[result] || result || '—';
}

function outcomeForGame(game) {
  const raw = game?.record?.result;
  if (['win', 'loss', 'draw'].includes(raw)) return raw;
  if (game?.result === '1-0') return game.playerColor === 'b' ? 'loss' : game.playerColor === 'w' ? 'win' : null;
  if (game?.result === '0-1') return game.playerColor === 'w' ? 'loss' : game.playerColor === 'b' ? 'win' : null;
  if (game?.result === '1/2-1/2') return 'draw';
  return null;
}

function resultMarkHTML(game) {
  const outcome = outcomeForGame(game);
  if (outcome) {
    return `<span class="result-mark result-${outcome}" title="${outcome}">${outcome === 'win' ? 'W' : outcome === 'loss' ? 'L' : 'D'}</span>`;
  }
  const text = game?.result === '1-0' ? '1' : game?.result === '0-1' ? '0' : game?.result === '1/2-1/2' ? '½' : '–';
  return `<span class="result-mark result-draw" title="${esc(resultText(game?.result))}">${text}</span>`;
}

function modeLabel(game) {
  if (!game) return '';
  if (game.mode === 'ai') return game.levelName ? `vs ${game.levelName}` : 'vs Stockfish';
  if (game.mode === 'local') return 'Local game';
  if (game.source === 'pgn') return 'Imported PGN';
  return 'Saved game';
}

function gameLabel(record) {
  if (!record) return 'Game';
  if (record.mode === 'ai') {
    const level = record.levelName || record.level || 'Stockfish';
    return record.playerColor === 'b' ? `${level} vs You` : `You vs ${level}`;
  }
  if (record.mode === 'local') return 'Local game';
  return record.label || 'Saved game';
}

function checkSquareFor(fen) {
  try {
    const chess = new Chess(fen);
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    const rows = chess.board();
    for (let row = 0; row < 8; row += 1) {
      for (let file = 0; file < 8; file += 1) {
        const piece = rows[row][file];
        if (piece && piece.type === 'k' && piece.color === turn) return `${'abcdefgh'[file]}${8 - row}`;
      }
    }
  } catch { /* ignore */ }
  return null;
}

function sanToUci(fen, san) {
  if (!san) return null;
  try {
    const chess = new Chess(fen);
    const move = chess.move(san);
    return move ? `${move.from}${move.to}${move.promotion || ''}` : null;
  } catch {
    return null;
  }
}

function bestMoveFor(ply) {
  const report = getMoveReport(ply);
  const before = viewState.game?.fens?.[ply - 1];
  if (!report || !before) return null;
  const uci = report.bestUci || sanToUci(before, report.bestSan);
  if (!uci) return null;
  const parsed = parseUci(uci);
  if (!parsed) return null;
  try {
    const chess = new Chess(before);
    const move = chess.move({ from: parsed.from, to: parsed.to, promotion: parsed.promotion });
    return move ? { ...move, uci } : null;
  } catch {
    return null;
  }
}

function bestFenFor(ply) {
  const before = viewState.game?.fens?.[ply - 1];
  const best = bestMoveFor(ply);
  if (!before || !best) return null;
  try {
    const chess = new Chess(before);
    chess.move({ from: best.from, to: best.to, promotion: best.promotion });
    return chess.fen();
  } catch {
    return null;
  }
}

function arrowsForPly(ply) {
  const move = viewState.game?.moves?.[ply - 1];
  if (!move) return [];
  const best = bestMoveFor(ply);
  if (best && best.uci !== move.lan) {
    return [
      { from: move.from, to: move.to, color: 'gold' },
      { from: best.from, to: best.to, color: 'accent' }
    ];
  }
  return [{ from: move.from, to: move.to, color: 'accent' }];
}

function pgnForGame() {
  const game = viewState.game;
  if (!game) return '';
  if (game.pgn) return game.pgn;
  try {
    const chess = new Chess(game.startFen);
    for (const move of game.moves) chess.move(move.san);
    chess.setHeader('White', game.white || 'White');
    chess.setHeader('Black', game.black || 'Black');
    chess.setHeader('Result', game.result || '*');
    return chess.pgn();
  } catch {
    return '';
  }
}

function evalAt(index) {
  const entry = viewState.report?.graph?.[index];
  if (!entry) return { text: '—', win: null };
  return { text: formatScore(entry.c, entry.m), win: winProbability(entry.c, entry.m) };
}

function currentIndex() {
  return viewState.inspectPly ? viewState.inspectPly - 1 : viewState.ply;
}

function currentFen() {
  const game = viewState.game;
  if (!game) return null;
  const index = viewState.inspectPly ? viewState.inspectPly - 1 : viewState.ply;
  return game.fens[clamp(index, 0, game.fens.length - 1)];
}

/* ------------------------------------------------------------------ */
/* Landing                                                             */
/* ------------------------------------------------------------------ */

function renderLanding() {
  viewState.mode = 'landing';
  if (viewState.analysing) {
    viewState.controller?.abort();
    try { appRef?.engine?.stopAnalysis(); } catch { /* ignore */ }
  }
  viewState.analysing = false;
  viewState.controller = null;
  viewState.progress = null;
  if (viewState.positionLoading) {
    try { appRef?.engine?.stopAnalysis(); } catch { /* ignore */ }
  }
  viewState.game = null;
  viewState.report = null;
  viewState.inspectPly = null;
  destroyBoards();
  removeKeyHandler();
  const games = [...(appRef.state.games || [])].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  const savedHTML = games.length
    ? `<div class="an-saved-list">${games.map(savedGameRow).join('')}</div>`
    : emptyState({
      iconName: 'activity',
      title: 'No finished games yet',
      text: 'Play a game, then come back to review it. You can also import a PGN or analyse any position.',
      action: '<a class="btn btn-primary btn-sm" href="#/play">Play a game</a>'
    });

  const importedHTML = importedGames.length
    ? `<div class="an-imported">
        <div class="an-section-title">Imported this session</div>
        <div class="an-saved-list">${importedGames.map(importedGameRow).join('')}</div>
      </div>`
    : '';

  rootEl.innerHTML = `
    <div class="an-landing">
      <section class="an-hero">
        <div class="an-hero-copy">
          <p class="eyebrow">${icon('activity', { size: 12 })} Personal review</p>
          <h2>Understand every move.</h2>
          <p>Run Stockfish over a finished game. See where the evaluation turned, what the engine preferred, and which positions to study next.</p>
          <div class="an-hero-actions">
            <button class="btn btn-primary" id="an-import">${icon('upload')} Import PGN</button>
            <button class="btn" id="an-fen">${icon('crosshair')} Analyse a position</button>
            <a class="btn btn-ghost" href="#/play">${icon('play')} Play a game</a>
          </div>
          <div class="an-hero-meta">
            <span class="chip">${icon('cpu', { size: 13 })} Stockfish 19</span>
            <span class="chip">${icon('shield', { size: 13 })} Runs locally</span>
            <span class="chip">${icon('chart', { size: 13 })} Real engine evals</span>
          </div>
        </div>
        <div class="an-hero-side">
          <div class="an-feature-list">
            <div class="an-feature">${icon('target')}<div><strong>Accuracy and centipawn loss</strong><span>Calculated from engine evaluations, never invented.</span></div></div>
            <div class="an-feature">${icon('alert-triangle')}<div><strong>Blunders, mistakes, inaccuracies</strong><span>Every move is classified with published-style thresholds.</span></div></div>
            <div class="an-feature">${icon('layers')}<div><strong>Critical moments</strong><span>Replay the position and compare your move with the engine's.</span></div></div>
            <div class="an-feature">${icon('book-open')}<div><strong>Opening and phase report</strong><span>See where the game changed and what to train next.</span></div></div>
          </div>
        </div>
      </section>

      <div class="an-grid">
        <section class="card an-saved-card">
          <div class="card-head">
            <div>
              <h3>Your games</h3>
              <p class="tiny faint">${games.length} saved game${games.length === 1 ? '' : 's'}</p>
            </div>
            <button class="btn btn-sm btn-outline" id="an-import-2">${icon('upload', { size: 14 })} Import</button>
          </div>
          <div class="an-saved-body">${savedHTML}${importedHTML}</div>
        </section>

        <aside class="card an-how-card">
          <div class="card-head"><h3>How the review works</h3></div>
          <div class="card-body an-how-body">
            <p class="small muted">The engine analyses every position in a Web Worker. The page stays responsive.</p>
            <div class="an-how-row"><span class="badge badge-accent">1</span><p>Choose a saved game or import a PGN.</p></div>
            <div class="an-how-row"><span class="badge badge-accent">2</span><p>Pick Quick, Standard or Deep. Deeper searches take longer.</p></div>
            <div class="an-how-row"><span class="badge badge-accent">3</span><p>Review the report, replay critical moments and compare moves.</p></div>
            <hr class="divider">
            <p class="tiny faint">${METHOD_NOTE}</p>
            <p class="tiny faint">Accuracy is not an Elo rating. The engine's evaluation is not a human rating. The report describes this game only.</p>
          </div>
        </aside>
      </div>
    </div>`;

  q('#an-import')?.addEventListener('click', () => openImportModal());
  q('#an-import-2')?.addEventListener('click', () => openImportModal());
  q('#an-fen')?.addEventListener('click', () => openFenModal());
  qa('[data-game-id]').forEach((button) => {
    button.addEventListener('click', () => {
      const record = appRef.state.games.find((game) => game.id === button.dataset.gameId);
      if (record) openGame(record);
    });
  });
  qa('[data-import-id]').forEach((button) => {
    button.addEventListener('click', () => {
      const game = importedGames.find((item) => item.id === button.dataset.importId);
      if (game) openImportedGame(game);
    });
  });
}

function savedGameRow(record) {
  const analysis = record.analysis;
  const color = record.playerColor === 'b' ? 'b' : 'w';
  const accuracy = analysis?.accuracyByColor?.[color]
    ?? (typeof analysis?.accuracy === 'number' ? analysis.accuracy : analysis?.accuracy?.overall);
  const partial = analysis && analysis.complete === false;
  const moveCount = movesLabel(record.movesSan?.length || record.moveCount || 0);
  return `<button class="an-game-row" data-game-id="${esc(record.id || '')}" type="button">
    ${resultMarkHTML({ record, result: record.result, playerColor: record.playerColor })}
    <span class="an-game-main">
      <strong>${esc(gameLabel(record))}</strong>
      <small>${esc(displayDate(record.date) || 'Date unknown')} · ${moveCount}${record.reason ? ` · ${esc(record.reason)}` : ''}</small>
    </span>
    <span class="an-game-meta">
      ${accuracy != null ? `<span class="an-game-acc">${accuracy}%</span><small>accuracy</small>` : '<span class="an-game-acc muted">—</span><small>not analysed</small>'}
      ${partial ? '<span class="badge badge-warn">Partial</span>' : ''}
    </span>
    <span class="an-game-chev">${icon('chevron-right', { size: 16 })}</span>
  </button>`;
}

function importedGameRow(game) {
  return `<button class="an-game-row" data-import-id="${esc(game.id)}" type="button">
    ${resultMarkHTML(game)}
    <span class="an-game-main">
      <strong>${esc(game.label)}</strong>
      <small>${esc(displayDate(game.date) || 'Imported PGN')} · ${movesLabel(game.moveCount)} · ${esc(resultText(game.result))}</small>
    </span>
    <span class="an-game-meta"><span class="badge badge-info">Session</span></span>
    <span class="an-game-chev">${icon('chevron-right', { size: 16 })}</span>
  </button>`;
}

/* ------------------------------------------------------------------ */
/* Import / FEN dialogs                                                */
/* ------------------------------------------------------------------ */

function openImportModal() {
  const body = `
    <div class="an-modal-grid">
      <div class="field">
        <label for="an-pgn-text">PGN</label>
        <textarea class="textarea an-pgn-text" id="an-pgn-text" placeholder="[Event &quot;My game&quot;]&#10;...&#10;1. e4 e5 2. Nf3 ..."></textarea>
      </div>
      <div class="row">
        <button class="btn btn-sm btn-outline" type="button" id="an-pgn-file">${icon('upload', { size: 14 })} Load a .pgn file</button>
        <button class="btn btn-sm btn-ghost" type="button" id="an-pgn-example">Use an example game</button>
      </div>
      <div class="an-error" id="an-pgn-error" hidden></div>
      <p class="tiny faint">Multiple games are supported. Each game must have its own [Event] header. Comments and variations are accepted; the main line is analysed.</p>
    </div>`;
  const modal = openModal({
    title: 'Import a PGN',
    subtitle: 'Paste one or more games. Nothing leaves your browser.',
    body,
    wide: true,
    actions: [
      { label: 'Cancel', variant: 'btn-ghost' },
      {
        label: 'Load games',
        variant: 'btn-primary',
        onClick: ({ modal: dialog, close }) => {
          const text = dialog.querySelector('#an-pgn-text')?.value || '';
          const errorBox = dialog.querySelector('#an-pgn-error');
          try {
            const { games, errors } = parsePgnGames(text);
            if (errors.length) toast(`${errors.length} game${errors.length === 1 ? '' : 's'} could not be read.`, 'warn');
            close();
            if (games.length === 1) openImportedGame(games[0]);
            else openGamePicker(games, errors);
          } catch (error) {
            if (errorBox) {
              errorBox.hidden = false;
              errorBox.textContent = error.message;
            }
            return false;
          }
          return true;
        }
      }
    ],
    onMount: (dialog) => {
      dialog.querySelector('#an-pgn-file')?.addEventListener('click', async () => {
        try {
          const file = await pickTextFile();
          const area = dialog.querySelector('#an-pgn-text');
          if (area) area.value = file.text;
        } catch { /* user cancelled */ }
      });
      dialog.querySelector('#an-pgn-example')?.addEventListener('click', () => {
        const area = dialog.querySelector('#an-pgn-text');
        if (area) area.value = EXAMPLE_PGN;
      });
    }
  });
  void modal;
}

function openGamePicker(games, errors = []) {
  const body = `
    <div class="an-picker">
      ${errors.length ? `<div class="an-warning">${errors.length} game${errors.length === 1 ? '' : 's'} could not be read. ${esc(errors[0])}</div>` : ''}
      <div class="an-saved-list">
        ${games.map((game, index) => `<button class="an-game-row" data-pick="${index}" type="button">
          ${resultMarkHTML(game)}
          <span class="an-game-main"><strong>${esc(game.label)}</strong><small>${esc(displayDate(game.date) || 'No date')} · ${movesLabel(game.moveCount)} · ${esc(resultText(game.result))}</small></span>
          <span class="an-game-chev">${icon('chevron-right', { size: 16 })}</span>
        </button>`).join('')}
      </div>
    </div>`;
  openModal({
    title: 'Choose a game',
    subtitle: `${games.length} games found in this PGN`,
    body,
    wide: true,
    onMount: (dialog, close) => {
      dialog.querySelectorAll('[data-pick]').forEach((button) => {
        button.addEventListener('click', () => {
          const game = games[Number(button.dataset.pick)];
          close();
          if (game) openImportedGame(game);
        });
      });
    }
  });
}

function openFenModal(prefill = '') {
  const body = `
    <div class="an-modal-grid">
      <div class="field">
        <label for="an-fen-input">FEN position</label>
        <textarea class="textarea an-fen-input" id="an-fen-input" placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1">${esc(prefill)}</textarea>
      </div>
      <div class="field">
        <label for="an-fen-preset">Search depth</label>
        <select class="select" id="an-fen-preset">
          ${Object.values(PRESETS).map((preset) => `<option value="${preset.id}" ${preset.id === viewState.preset ? 'selected' : ''}>${preset.label} — depth ${preset.depth}</option>`).join('')}
        </select>
      </div>
      <div class="an-error" id="an-fen-error" hidden></div>
      <p class="tiny faint">A position report shows the engine evaluation, best move and main line. It does not produce move accuracy because there is no game.</p>
    </div>`;
  openModal({
    title: 'Analyse a position',
    subtitle: 'Paste a FEN. The engine runs locally.',
    body,
    actions: [
      { label: 'Cancel', variant: 'btn-ghost' },
      {
        label: 'Analyse position',
        variant: 'btn-primary',
        onClick: ({ modal, close }) => {
          const fen = modal.querySelector('#an-fen-input')?.value || '';
          const preset = modal.querySelector('#an-fen-preset')?.value || 'standard';
          const errorBox = modal.querySelector('#an-fen-error');
          try {
            validateFen(fen);
            close();
            runPositionAnalysis(fen.trim(), preset);
          } catch (error) {
            if (errorBox) {
              errorBox.hidden = false;
              errorBox.textContent = error.message;
            }
            return false;
          }
          return true;
        }
      }
    ]
  });
}

/* ------------------------------------------------------------------ */
/* Workspace                                                           */
/* ------------------------------------------------------------------ */

function normalizeSavedReport(analysis) {
  if (!analysis) return null;
  const report = { ...analysis };
  if (typeof analysis.accuracy === 'number') {
    report.accuracy = analysis.accuracyByColor || { w: null, b: null, overall: analysis.accuracy };
  }
  if (!report.summary) {
    const counts = analysis.counts || {};
    report.summary = {
      white: { accuracy: report.accuracy?.w ?? null, acpl: analysis.acpl?.w ?? null, counts: counts.w || {}, moves: analysis.assessed?.w || 0, bestMoves: counts.w?.best || 0 },
      black: { accuracy: report.accuracy?.b ?? null, acpl: analysis.acpl?.b ?? null, counts: counts.b || {}, moves: analysis.assessed?.b || 0, bestMoves: counts.b?.best || 0 }
    };
  }
  if (!Array.isArray(report.recommendations)) report.recommendations = [];
  if (!Array.isArray(report.phases)) report.phases = [];
  if (!Array.isArray(report.graph)) report.graph = [];
  if (!Array.isArray(report.moves)) report.moves = [];
  if (!Array.isArray(report.criticalMoments)) report.criticalMoments = [];
  if (!Array.isArray(report.missedChances)) report.missedChances = [];
  return report;
}

function openGame(record, { autoAnalyse = false } = {}) {
  try {
    const game = loadSavedGame(record);
    viewState = { ...freshState(), mode: 'workspace', game, report: normalizeSavedReport(record.analysis) };
    viewState.preset = autoAnalyse && !viewState.report ? 'quick' : viewState.report?.preset || 'standard';
    viewState.orientation = game.playerColor === 'b' ? 'black' : 'white';
    viewState.ply = 0;
    viewState.tab = 'summary';
    appRef.pendingAnalysisGameId = null;
    renderWorkspace();
    if (autoAnalyse && !viewState.report && game.moves.length) {
      setTimeout(() => {
        if (destroyed || viewState.mode !== 'workspace' || viewState.game !== game || viewState.analysing || viewState.report) return;
        toast('Running a quick engine review of your finished game…', 'info', { timeout: 3000 });
        runAnalysis();
      }, 400);
    }
  } catch (error) {
    toast(error.message, 'error', { timeout: 6000 });
    renderLanding();
  }
}

function openImportedGame(game) {
  if (!importedGames.some((item) => item.id === game.id)) importedGames.unshift(game);
  viewState = { ...freshState(), mode: 'workspace', game, report: null };
  viewState.orientation = 'white';
  viewState.ply = 0;
  viewState.tab = 'summary';
  renderWorkspace();
}

function renderWorkspace() {
  const game = viewState.game;
  if (!game) { renderLanding(); return; }
  viewState.mode = 'workspace';
  viewState.inspectPly = null;
  destroyBoards();
  removeKeyHandler();

  const report = viewState.report;
  const moves = game.moves || [];
  const summaryHTML = renderSummaryHTML();
  const movesHTML = renderMovesHTML();
  const graphHTML = renderGraphHTML();
  const momentsHTML = renderMomentsHTML();
  const chancesHTML = renderChancesHTML();
  const presetButtons = Object.values(PRESETS).map((preset) => `
    <button type="button" data-preset="${preset.id}" class="${viewState.preset === preset.id ? 'active' : ''}" title="${esc(preset.note)}">${preset.label}</button>`).join('');

  rootEl.innerHTML = `
    <div class="an-workspace">
      <div class="an-toolbar">
        <button class="btn btn-ghost btn-sm" id="an-back" type="button">${icon('arrow-left', { size: 15 })} Saved games</button>
        <div class="an-title">
          <h2>${esc(game.label)}</h2>
          <div class="an-meta">
            ${resultMarkHTML(game)}
            <span>${esc(resultText(game.result))}</span>
            <span>·</span>
            <span>${movesLabel(moves.length)}</span>
            ${game.date ? `<span>·</span><span>${esc(displayDate(game.date))}</span>` : ''}
            <span>·</span><span>${esc(modeLabel(game))}</span>
            ${report ? `<span class="badge ${report.complete ? 'badge-accent' : 'badge-warn'}">${report.complete ? 'Analysed' : 'Partial'}</span>` : ''}
          </div>
        </div>
        <div class="an-toolbar-actions">
          <div class="segmented an-presets" role="group" aria-label="Analysis depth">${presetButtons}</div>
          <button class="btn btn-primary" id="an-run" type="button" ${moves.length ? '' : 'disabled'}>${icon('activity', { size: 15 })} ${report ? 'Re-analyse' : 'Analyse game'}</button>
        </div>
      </div>

      <div class="an-engine-note">
        ${icon('cpu', { size: 13 })}
        <span>${report ? `${esc(report.engine)} · depth ${report.depth ?? '—'}` : 'Stockfish 19 · analysis has not run yet'}</span>
        ${report?.fallback ? '<span class="badge badge-warn">Fallback engine · limited depth</span>' : ''}
        <span class="an-engine-spacer"></span>
        <span class="tiny faint">${report ? `${report.assessedMoves ?? 0} of ${report.totalMoves ?? moves.length} positions assessed` : 'Runs in a Web Worker'}</span>
      </div>

      <div class="card an-progress" id="an-progress" hidden>
        <div class="an-progress-head">
          <div><strong id="an-progress-title">Preparing engine…</strong><span class="tiny faint" id="an-progress-eta"></span></div>
          <button class="btn btn-sm btn-ghost" id="an-cancel" type="button">Cancel</button>
        </div>
        <div class="progress"><span id="an-progress-bar" style="width:0%"></span></div>
        <div class="an-progress-foot"><span class="tiny faint">Stockfish searches one position at a time. You can keep reading the page.</span></div>
      </div>

      <div class="an-layout">
        <section class="an-main">
          <div class="card an-board-card">
            ${playerBarHTML(viewState.orientation === 'white' ? 'b' : 'w')}
            <div class="an-board-wrap"><div id="an-board"></div></div>
            ${playerBarHTML(viewState.orientation === 'white' ? 'w' : 'b')}
            <div class="an-controls">
              <button class="icon-btn" data-nav="first" type="button" aria-label="First move" title="First move">${icon('chevrons-left')}</button>
              <button class="icon-btn" data-nav="prev" type="button" aria-label="Previous move" title="Previous move">${icon('chevron-left')}</button>
              <button class="icon-btn" data-nav="next" type="button" aria-label="Next move" title="Next move">${icon('chevron-right')}</button>
              <button class="icon-btn" data-nav="last" type="button" aria-label="Last move" title="Last move">${icon('chevrons-right')}</button>
              <span class="an-control-sep"></span>
              <button class="icon-btn" id="an-flip" type="button" aria-label="Flip board" title="Flip board">${icon('flip')}</button>
              <button class="icon-btn" id="an-copy-pgn" type="button" aria-label="Copy PGN" title="Copy PGN">${icon('copy')}</button>
              <button class="btn btn-sm btn-outline an-best-btn" id="an-best" type="button" ${report && moves.length ? '' : 'disabled'}>${icon('bulb', { size: 14 })} Best move</button>
            </div>
            <div class="an-caption" id="an-caption">Start position</div>
            <div class="an-eval-strip">
              <span class="an-eval-label">Eval</span>
              <strong class="an-eval-value" id="an-eval-value">—</strong>
              <span class="an-eval-bar"><span id="an-eval-bar" style="width:50%"></span></span>
              <span class="an-eval-note" id="an-eval-note">${report ? 'Engine evaluation' : 'Run analysis to see evaluations'}</span>
            </div>
          </div>

          <div id="an-compare"></div>

          <div class="card an-graph-card">
            <div class="an-section-head">
              <div><h3>Evaluation graph</h3><p class="tiny faint">White's win probability from the engine evaluation. Click to jump.</p></div>
              <span class="an-graph-now" id="an-graph-now">${report ? 'Start position' : 'No analysis yet'}</span>
            </div>
            ${graphHTML}
          </div>

          ${momentsHTML}
          ${chancesHTML}
        </section>

        <aside class="an-side card">
          <div class="tabs an-tabs" role="tablist">
            <button class="tab ${viewState.tab === 'summary' ? 'active' : ''}" data-tab="summary" type="button" role="tab">${icon('file-text', { size: 14 })} Summary</button>
            <button class="tab ${viewState.tab === 'moves' ? 'active' : ''}" data-tab="moves" type="button" role="tab">${icon('list', { size: 14 })} Moves</button>
          </div>
          <div class="an-side-body">
            <div class="tab-panel ${viewState.tab === 'summary' ? 'active' : ''}" id="an-summary">${summaryHTML}</div>
            <div class="tab-panel ${viewState.tab === 'moves' ? 'active' : ''}" id="an-moves">${movesHTML}</div>
          </div>
        </aside>
      </div>
    </div>`;

  board = new ChessBoard(q('#an-board'), {
    fen: game.fens[0],
    orientation: viewState.orientation,
    theme: appRef.settings.boardTheme,
    pieceSet: appRef.settings.pieceSet,
    showCoords: appRef.settings.showCoords,
    animation: appRef.settings.animation,
    interactive: false
  });

  createMomentBoards();
  bindWorkspaceEvents();
  setAnalysingUI(viewState.analysing);
  updateBoard();
  updateMoveListCurrent();
  updateGraphCursor();
  if (viewState.tab === 'moves') scrollCurrentMove();
}

function playerBarHTML(color) {
  const game = viewState.game;
  const name = color === 'w' ? game.white : game.black;
  const accuracy = viewState.report?.accuracy?.[color];
  const turn = currentFen()?.split(' ')[1] === color;
  return `<div class="an-player ${turn ? 'active' : ''}" data-color="${color}">
    <span class="avatar"><img src="assets/pieces/${appRef.settings.pieceSet}/${color}K.svg" alt=""></span>
    <div class="an-player-info">
      <strong>${esc(name)}</strong>
      <small>${color === 'w' ? 'White' : 'Black'}${game.record?.mode === 'ai' && game.playerColor === color ? ' · You' : ''}</small>
    </div>
    <div class="an-player-stats">
      <span class="an-acc">${accuracy != null ? `${accuracy}%` : '—'}</span>
      <small>accuracy</small>
    </div>
  </div>`;
}

function renderSummaryHTML() {
  const report = viewState.report;
  const game = viewState.game;
  if (!game.moves.length) {
    return `<div class="an-cta">
      <div class="an-cta-icon">${icon('file-text', { size: 22 })}</div>
      <h3>This PGN has no moves</h3>
      <p class="small muted">A game analysis needs at least one move. Use the position analyser for a single FEN.</p>
      <button class="btn btn-primary btn-sm" id="an-open-fen" type="button">${icon('crosshair', { size: 14 })} Analyse a position</button>
    </div>`;
  }
  if (!report) {
    return `<div class="an-cta">
      <div class="an-cta-icon">${icon('activity', { size: 22 })}</div>
      <h3>Ready to review</h3>
      <p class="small muted">The engine will assess every position, classify each move and find the turning points. Nothing is invented: if the engine cannot run, you will see an error.</p>
      ${viewState.error ? `<div class="an-error">${esc(viewState.error)}</div>` : ''}
      <button class="btn btn-primary" id="an-run-cta" type="button" ${viewState.analysing ? 'disabled' : ''}>${icon('activity', { size: 15 })} ${viewState.analysing ? 'Analysing…' : 'Analyse this game'}</button>
      <p class="tiny faint">Depth ${PRESETS[viewState.preset]?.depth ?? '—'} · ${esc(PRESETS[viewState.preset]?.label || 'Standard')} · runs locally</p>
    </div>`;
  }

  const white = getPlayerSummary(report, 'w');
  const black = getPlayerSummary(report, 'b');
  const incomplete = report.complete === false;
  return `
    <div class="an-scorecard">
      ${scoreCard('White', 'w', white)}
      ${scoreCard('Black', 'b', black)}
    </div>
    <div class="an-overall-row">
      <div><span>Overall accuracy</span><strong>${accuracyText(report.accuracy?.overall)}</strong></div>
      <div><span>Positions assessed</span><strong>${report.assessedMoves ?? '—'} <small>/ ${report.totalMoves ?? game.moves.length}</small></strong></div>
      <div><span>Engine depth</span><strong>${report.depth ?? '—'}</strong></div>
    </div>
    ${incomplete ? `<div class="an-warning">Partial analysis: ${report.assessedMoves ?? 0} of ${report.totalMoves ?? game.moves.length} positions were assessed. The figures below cover only those positions.${(report.errorCount || report.errors?.length) ? ` ${report.errorCount || report.errors.length} engine error${(report.errorCount || report.errors.length) === 1 ? '' : 's'} occurred.` : ''}</div>` : ''}
    ${report.fallback ? '<div class="an-warning">The built-in fallback engine was used. Its search is much shallower than Stockfish, so treat the report as a rough guide.</div>' : ''}

    <div class="an-section-title">Phase performance</div>
    <div class="table-wrap">
      <table class="an-phase-table">
        <thead><tr><th>Phase</th><th>White</th><th>Black</th></tr></thead>
        <tbody>
          ${(report.phases || []).map((phase) => `<tr>
            <td><strong>${esc(phase.label)}</strong><small>${esc(phase.note || '')}</small></td>
            <td>${phaseCell(phase.w)}</td>
            <td>${phaseCell(phase.b)}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>

    <div class="an-section-title">Opening</div>
    ${report.opening ? `<div class="an-opening">
      <span class="badge badge-gold">${esc(report.opening.eco || 'ECO')}</span>
      <div><strong>${esc(report.opening.name)}</strong><small>${esc(report.opening.source || 'Opening database')}${report.opening.variation ? ` · ${esc(report.opening.variation)}` : ''}</small></div>
    </div>` : '<p class="tiny faint">No opening match was found in the offline database for this line.</p>'}

    <div class="an-section-title">Recommended improvements</div>
    <ul class="an-rec-list">
      ${(report.recommendations || []).map((item) => `<li>${icon('arrow-right', { size: 13 })}<span>${esc(item)}</span></li>`).join('')}
    </ul>

    <p class="an-method">${esc(report.method || METHOD_NOTE)}</p>
    <p class="an-method">Accuracy and classifications describe this game only. They are not an Elo rating.</p>`;
}

function scoreCard(label, color, summary) {
  const counts = summary?.counts || {};
  const accuracy = summary?.accuracy;
  return `<div class="an-score-card">
    <div class="an-score-head"><span class="an-piece-dot ${color}"></span><strong>${label}</strong><span class="an-score-moves">${summary?.moves || 0} moves</span></div>
    <div class="an-score-main">
      <div class="an-ring" style="--pct:${Number.isFinite(accuracy) ? accuracy : 0};--ring:${color === 'w' ? '#e8eef7' : '#8fa3bb'}">
        <span>${Number.isFinite(accuracy) ? accuracy : '—'}<small>%</small></span>
      </div>
      <div class="an-score-facts">
        <div><span>Avg. centipawn loss</span><strong>${summary?.acpl ?? '—'}</strong></div>
        <div><span>Best moves</span><strong>${summary?.bestMoves ?? 0}</strong></div>
      </div>
    </div>
    <div class="an-counts">
      ${countChip('Blunders', counts.blunder, 'blunder')}
      ${countChip('Mistakes', counts.mistake, 'mistake')}
      ${countChip('Inaccuracies', counts.inaccuracy, 'inaccuracy')}
    </div>
  </div>`;
}

function countChip(label, value, tone) {
  return `<span class="an-count tone-${tone}"><strong>${value ?? 0}</strong><span>${label}</span></span>`;
}

function phaseCell(summary) {
  if (!summary || !summary.moves) return '<span class="faint">—</span>';
  return `<span class="an-phase-acc">${summary.accuracy ?? '—'}%</span><small>${summary.moves} moves</small>`;
}

function renderMovesHTML() {
  const game = viewState.game;
  const moves = game.moves || [];
  if (!moves.length) return '<div class="an-cta small"><p class="faint">No moves in this game.</p></div>';
  const byPly = new Map(reportMoves(viewState.report).map((move) => [move.ply, move]));
  let rows = '';
  for (let index = 0; index < moves.length; index += 2) {
    const white = moves[index];
    const black = moves[index + 1];
    rows += `<tr>
      <td class="an-move-no">${Math.floor(index / 2) + 1}.</td>
      <td>${moveButton(white, index + 1, byPly)}</td>
      <td>${black ? moveButton(black, index + 2, byPly) : ''}</td>
    </tr>`;
  }
  return `<div class="an-moves-scroll" id="an-moves-scroll">
    <table class="an-move-table"><tbody>${rows}</tbody></table>
  </div>
  <div class="an-legend">
    ${Object.entries(CLASS_META).filter(([key]) => key !== 'unassessed').map(([, meta]) => `<span class="an-legend-item tone-${meta.tone}"><b>${meta.symbol}</b>${meta.label}</span>`).join('')}
  </div>
  <p class="tiny faint an-move-note">Click a move to jump to its position. Tags come from the engine report.</p>`;
}

function moveButton(move, ply, byPly) {
  const report = byPly.get(ply);
  const meta = report?.classification ? CLASS_META[report.classification] : null;
  return `<button class="an-move-btn ${meta ? `tone-${meta.tone}` : ''} ${ply === viewState.ply ? 'current' : ''}" data-ply="${ply}" type="button" title="${meta ? esc(meta.label) : 'Not assessed'}">
    <span>${esc(move.san)}</span>
    ${meta ? `<span class="an-move-tag">${meta.symbol}</span>` : ''}
  </button>`;
}

function renderGraphHTML() {
  const report = viewState.report;
  const graph = report?.graph || [];
  if (!report || graph.length < 2) {
    return `<div class="an-graph-empty">${icon('activity', { size: 20 })}<p>${report ? 'Not enough positions were assessed to draw a graph.' : 'Run the analysis to see the evaluation graph.'}</p></div>`;
  }
  const width = 1000;
  const height = 170;
  const padL = 34;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const n = graph.length;
  const x = (index) => padL + (index / (n - 1)) * (width - padL - padR);
  const y = (win) => padT + (1 - win / 100) * (height - padT - padB);
  viewState.graphX = x;

  const segments = [];
  let current = [];
  graph.forEach((entry, index) => {
    if (!entry) {
      if (current.length) segments.push(current);
      current = [];
    } else {
      current.push({ index, win: winProbability(entry.c, entry.m) });
    }
  });
  if (current.length) segments.push(current);

  let paths = '';
  for (const segment of segments) {
    if (segment.length === 1) {
      paths += `<circle cx="${x(segment[0].index).toFixed(1)}" cy="${y(segment[0].win).toFixed(1)}" r="3" class="an-graph-line-dot"/>`;
      continue;
    }
    const points = segment.map((point) => `${x(point.index).toFixed(1)},${y(point.win).toFixed(1)}`).join(' ');
    const area = `M ${x(segment[0].index).toFixed(1)} ${y(50).toFixed(1)} L ${segment.map((point) => `${x(point.index).toFixed(1)} ${y(point.win).toFixed(1)}`).join(' L ')} L ${x(segment[segment.length - 1].index).toFixed(1)} ${y(50).toFixed(1)} Z`;
    paths += `<path d="${area}" class="an-graph-area"/><polyline points="${points}" class="an-graph-line"/>`;
  }

  const markers = reportMoves(report)
    .filter((move) => ['blunder', 'mistake'].includes(move.classification) && graph[move.ply])
    .map((move) => {
      const entry = graph[move.ply];
      return `<circle cx="${x(move.ply).toFixed(1)}" cy="${y(winProbability(entry.c, entry.m)).toFixed(1)}" r="4" class="an-graph-dot tone-${move.classification}"><title>Move ${move.moveNumber}${move.color === 'w' ? '.' : '...'} ${esc(move.san)} — ${CLASS_META[move.classification].label}</title></circle>`;
    }).join('');

  const hits = graph.map((entry, index) => {
    const left = index === 0 ? padL : (x(index - 1) + x(index)) / 2;
    const right = index === n - 1 ? width - padR : (x(index) + x(index + 1)) / 2;
    const label = index === 0 ? 'Start position' : `Move ${Math.ceil(index / 2)}${index % 2 ? '.' : '...'}`;
    const value = entry ? formatScore(entry.c, entry.m) : 'Not assessed';
    return `<rect x="${left.toFixed(1)}" y="${padT}" width="${Math.max(1, right - left).toFixed(1)}" height="${height - padT - padB}" class="an-graph-hit" data-ply="${index}"><title>${label} · ${value}</title></rect>`;
  }).join('');

  const labels = [];
  const step = n > 60 ? 20 : n > 30 ? 10 : 5;
  for (let index = 0; index < n; index += step) {
    labels.push(`<text x="${x(index).toFixed(1)}" y="${height - 7}" class="an-graph-axis" text-anchor="middle">${Math.ceil(index / 2)}</text>`);
  }
  if ((n - 1) % step !== 0) {
    labels.push(`<text x="${x(n - 1).toFixed(1)}" y="${height - 7}" class="an-graph-axis" text-anchor="end">${Math.ceil((n - 1) / 2)}</text>`);
  }

  const cursorIndex = currentIndex();
  return `<div class="an-graph-wrap">
    <svg class="an-graph-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Evaluation graph. Above the middle line means White is more likely to win.">
      <line x1="${padL}" y1="${y(50).toFixed(1)}" x2="${width - padR}" y2="${y(50).toFixed(1)}" class="an-graph-mid"/>
      <text x="4" y="${padT + 4}" class="an-graph-side">White</text>
      <text x="4" y="${y(50) + 4}" class="an-graph-side">Equal</text>
      <text x="4" y="${height - padB + 4}" class="an-graph-side">Black</text>
      ${paths}
      ${markers}
      <line x1="${x(cursorIndex).toFixed(1)}" y1="${padT}" x2="${x(cursorIndex).toFixed(1)}" y2="${height - padB}" class="an-graph-cursor" id="an-graph-cursor"/>
      ${hits}
      ${labels.join('')}
    </svg>
    <div class="an-graph-legend">
      <span><i class="an-dot tone-blunder"></i> Blunder</span>
      <span><i class="an-dot tone-mistake"></i> Mistake</span>
      <span class="an-graph-legend-note">Above the line: White is more likely to win. Below: Black.</span>
    </div>
  </div>`;
}

function renderMomentsHTML() {
  const report = viewState.report;
  if (!report) return '';
  const moments = report.criticalMoments || [];
  if (!moments.length) {
    return `<div class="card an-section-card">
      <div class="an-section-head"><div><h3>Critical moments</h3><p class="tiny faint">The largest swings in win probability.</p></div></div>
      <p class="small faint">No turning points above the threshold were found at this depth.</p>
    </div>`;
  }
  return `<div class="card an-section-card an-moments">
    <div class="an-section-head"><div><h3>Critical moments</h3><p class="tiny faint">The positions where the game changed most. Replay them or compare the moves.</p></div><span class="badge badge-outline">${moments.length}</span></div>
    <div class="an-moment-list">
      ${moments.map((moment) => {
        const meta = CLASS_META[moment.classification] || CLASS_META.unassessed;
        return `<article class="an-moment">
          <div class="an-moment-board" data-moment-ply="${moment.ply}"></div>
          <div class="an-moment-body">
            <div class="row">
              <span class="an-class tone-${meta.tone}">${meta.symbol} ${meta.label}</span>
              <span class="tiny faint">Move ${moment.moveNumber} · ${moment.color === 'w' ? 'White' : 'Black'}</span>
              <span class="tiny faint">−${Math.round(moment.winLoss)}% win chance</span>
            </div>
            <p class="an-moment-text">${esc(moment.narrative)}</p>
            <div class="an-moment-compare">
              <span>Played <b>${esc(moment.san)}</b> <small>${esc(moment.evalAfter || '')}</small></span>
              <span>Engine <b>${esc(moment.bestSan || '—')}</b></span>
            </div>
            <div class="row an-moment-actions">
              <button class="btn btn-sm btn-outline" data-replay="${moment.ply}" type="button">${icon('play', { size: 13 })} Replay</button>
              ${moment.bestSan ? `<button class="btn btn-sm btn-ghost" data-compare="${moment.ply}" type="button">${icon('scale', { size: 13 })} Compare</button>` : ''}
            </div>
          </div>
        </article>`;
      }).join('')}
    </div>
  </div>`;
}

function renderChancesHTML() {
  const report = viewState.report;
  if (!report) return '';
  const chances = report.missedChances || [];
  if (!chances.length) return '';
  return `<div class="card an-section-card an-chances">
    <div class="an-section-head"><div><h3>Missed tactical chances</h3><p class="tiny faint">Positions where the engine found a stronger continuation.</p></div><span class="badge badge-outline">${chances.length}</span></div>
    <div class="an-chance-list">
      ${chances.map((chance) => `<div class="an-chance">
        <div class="an-chance-main">
          <div class="row"><strong>Move ${chance.moveNumber} · ${chance.color === 'w' ? 'White' : 'Black'}</strong><span class="tiny faint">${esc(chance.san)} → ${esc(chance.bestSan || '—')}</span></div>
          <p class="tiny muted">${esc(chance.narrative)}</p>
          <div class="row">${(chance.motifs || []).map((motif) => `<span class="badge badge-info">${esc(motif)}</span>`).join('')}</div>
        </div>
        <button class="btn btn-sm btn-outline" data-show-chance="${chance.ply}" type="button">Show</button>
      </div>`).join('')}
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Board and interaction                                               */
/* ------------------------------------------------------------------ */

function createMomentBoards() {
  qa('[data-moment-ply]').forEach((container) => {
    const ply = Number(container.dataset.momentPly);
    const fen = viewState.game?.fens?.[ply - 1];
    if (!fen) return;
    const lastMove = ply > 1 ? viewState.game.moves[ply - 2] : null;
    try {
      const mini = createMiniBoard(container, fen, {
        orientation: viewState.orientation,
        theme: appRef.settings.boardTheme,
        pieceSet: appRef.settings.pieceSet,
        lastMove,
        arrows: arrowsForPly(ply)
      });
      miniBoards.push(mini);
    } catch (error) {
      console.warn('Could not draw moment board', error);
    }
  });
}

function bindWorkspaceEvents() {
  q('#an-back')?.addEventListener('click', () => {
    if (viewState.analysing) {
      viewState.controller?.abort();
      appRef.engine?.stopAnalysis();
    }
    renderLanding();
  });
  q('#an-run')?.addEventListener('click', runAnalysis);
  q('#an-run-cta')?.addEventListener('click', runAnalysis);
  q('#an-open-fen')?.addEventListener('click', () => {
    if (viewState.analysing) {
      toast('Wait for the current analysis to finish, or cancel it first.', 'info');
      return;
    }
    openFenModal(viewState.game?.startFen || '');
  });
  q('#an-cancel')?.addEventListener('click', cancelAnalysis);
  q('#an-flip')?.addEventListener('click', () => {
    viewState.orientation = viewState.orientation === 'white' ? 'black' : 'white';
    renderWorkspace();
  });
  q('#an-copy-pgn')?.addEventListener('click', async () => {
    const pgn = pgnForGame();
    if (!pgn) { toast('This game has no PGN to copy.', 'warn'); return; }
    const ok = await copyText(pgn);
    toast(ok ? 'PGN copied.' : 'Could not copy the PGN.', ok ? 'success' : 'error');
  });
  q('#an-best')?.addEventListener('click', () => {
    const ply = viewState.inspectPly || viewState.ply || 1;
    if (ply >= 1) showBestForPly(ply);
  });
  qa('[data-nav]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.nav;
      const total = viewState.game.moves.length;
      if (action === 'first') goToPly(0);
      else if (action === 'prev') goToPly((viewState.inspectPly || viewState.ply) - 1);
      else if (action === 'next') goToPly((viewState.inspectPly || viewState.ply) + 1);
      else if (action === 'last') goToPly(total);
    });
  });
  qa('[data-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      if (viewState.analysing) return;
      viewState.preset = button.dataset.preset;
      qa('[data-preset]').forEach((item) => item.classList.toggle('active', item.dataset.preset === viewState.preset));
      const run = q('#an-run');
      if (run) run.innerHTML = `${icon('activity', { size: 15 })} ${viewState.report ? 'Re-analyse' : 'Analyse game'}`;
      toast(`${PRESETS[viewState.preset].label} selected. ${viewState.report ? 'Run the analysis to refresh the report.' : 'Start the analysis when ready.'}`, 'info', { timeout: 2600 });
    });
  });
  qa('[data-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      viewState.tab = button.dataset.tab;
      qa('[data-tab]').forEach((item) => item.classList.toggle('active', item.dataset.tab === viewState.tab));
      qa('.an-side .tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id === `an-${viewState.tab}`));
      if (viewState.tab === 'moves') scrollCurrentMove();
    });
  });
  qa('.an-move-btn').forEach((button) => {
    button.addEventListener('click', () => goToPly(Number(button.dataset.ply)));
  });
  qa('.an-graph-hit').forEach((rect) => {
    rect.addEventListener('click', () => goToPly(Number(rect.dataset.ply)));
  });
  qa('[data-replay]').forEach((button) => {
    button.addEventListener('click', () => showBestForPly(Number(button.dataset.replay)));
  });
  qa('[data-compare]').forEach((button) => {
    button.addEventListener('click', () => showBestForPly(Number(button.dataset.compare)));
  });
  qa('[data-show-chance]').forEach((button) => {
    button.addEventListener('click', () => showBestForPly(Number(button.dataset.showChance)));
  });
  addKeyHandler();
}

function addKeyHandler() {
  removeKeyHandler();
  keyHandler = (event) => {
    if (viewState.mode !== 'workspace') return;
    if (document.querySelector('.modal-backdrop')) return;
    const tag = event.target?.tagName?.toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag) || event.target?.isContentEditable) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); goToPly((viewState.inspectPly || viewState.ply) - 1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); goToPly((viewState.inspectPly || viewState.ply) + 1); }
    else if (event.key === 'Home') { event.preventDefault(); goToPly(0); }
    else if (event.key === 'End') { event.preventDefault(); goToPly(viewState.game?.moves.length || 0); }
    else if (event.key.toLowerCase() === 'f') {
      viewState.orientation = viewState.orientation === 'white' ? 'black' : 'white';
      renderWorkspace();
    }
  };
  document.addEventListener('keydown', keyHandler);
}

function removeKeyHandler() {
  if (keyHandler) document.removeEventListener('keydown', keyHandler);
  keyHandler = null;
}

function goToPly(ply) {
  const game = viewState.game;
  if (!game) return;
  viewState.inspectPly = null;
  destroyCompareBoards();
  const compare = q('#an-compare');
  if (compare) compare.innerHTML = '';
  viewState.ply = clamp(Number(ply) || 0, 0, game.moves.length);
  updateBoard();
  updateMoveListCurrent();
  updateGraphCursor();
}

function updateBoard() {
  const game = viewState.game;
  if (!game || !board) return;
  const index = viewState.inspectPly ? viewState.inspectPly - 1 : viewState.ply;
  const fen = game.fens[clamp(index, 0, game.fens.length - 1)];
  const lastMove = viewState.inspectPly
    ? (viewState.inspectPly > 1 ? game.moves[viewState.inspectPly - 2] : null)
    : (viewState.ply > 0 ? game.moves[viewState.ply - 1] : null);
  board.setPosition(fen, { lastMove, checkSquare: checkSquareFor(fen), animate: true });
  board.setArrows(viewState.inspectPly ? arrowsForPly(viewState.inspectPly) : []);
  const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  qa('.an-player').forEach((bar) => bar.classList.toggle('active', bar.dataset.color === turn));
  const caption = q('#an-caption');
  if (caption) {
    if (viewState.inspectPly) caption.textContent = `Before move ${Math.ceil(viewState.inspectPly / 2)} · ${viewState.inspectPly % 2 ? 'White' : 'Black'} to move`;
    else if (viewState.ply === 0) caption.textContent = 'Start position';
    else caption.textContent = `Move ${Math.ceil(viewState.ply / 2)}${viewState.ply % 2 ? '.' : '...'} ${game.moves[viewState.ply - 1]?.san || ''} · ${turn === 'w' ? 'White' : 'Black'} to move`;
  }
  updateEvalStrip();
  updateGraphCursor();
  const bestButton = q('#an-best');
  if (bestButton) bestButton.disabled = !viewState.report || !game.moves.length;
}

function updateEvalStrip() {
  const value = q('#an-eval-value');
  const bar = q('#an-eval-bar');
  const note = q('#an-eval-note');
  if (!value || !bar || !note) return;
  if (!viewState.report) {
    value.textContent = '—';
    bar.style.width = '50%';
    note.textContent = 'Run analysis to see evaluations';
    return;
  }
  const index = currentIndex();
  const entry = viewState.report.graph?.[index];
  if (!entry) {
    value.textContent = '—';
    bar.style.width = '50%';
    note.textContent = 'Position not assessed';
    return;
  }
  const win = winProbability(entry.c, entry.m);
  value.textContent = formatScore(entry.c, entry.m);
  bar.style.width = `${win.toFixed(1)}%`;
  note.textContent = `White ${win.toFixed(0)}% · ${viewState.inspectPly ? 'before move' : 'after move'}`;
}

function updateMoveListCurrent() {
  qa('.an-move-btn').forEach((button) => {
    const ply = Number(button.dataset.ply);
    button.classList.toggle('current', ply === viewState.ply);
    button.classList.toggle('inspect', ply === viewState.inspectPly);
  });
  if (viewState.tab === 'moves') scrollCurrentMove();
}

function scrollCurrentMove() {
  const button = q(`.an-move-btn[data-ply="${viewState.inspectPly || viewState.ply}"]`);
  button?.scrollIntoView({ block: 'nearest' });
}

function updateGraphCursor() {
  const cursor = q('#an-graph-cursor');
  const index = currentIndex();
  if (cursor && viewState.graphX) {
    const x = viewState.graphX(index);
    cursor.setAttribute('x1', x);
    cursor.setAttribute('x2', x);
  }
  qa('.an-graph-hit').forEach((rect) => rect.classList.toggle('current', Number(rect.dataset.ply) === index));
  const now = q('#an-graph-now');
  if (now) {
    if (!viewState.report) now.textContent = 'No analysis yet';
    else if (index === 0) now.textContent = `Start · ${evalAt(0).text}`;
    else now.textContent = `Move ${Math.ceil(index / 2)}${index % 2 ? '.' : '...'} · ${evalAt(index).text}`;
  }
}

function showBestForPly(ply) {
  const game = viewState.game;
  if (!game || !viewState.report || ply < 1 || ply > game.moves.length) return;
  viewState.inspectPly = ply;
  renderComparePanel(ply);
  updateBoard();
  updateMoveListCurrent();
  updateGraphCursor();
  q('.an-board-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function renderComparePanel(ply) {
  const game = viewState.game;
  const move = game?.moves?.[ply - 1];
  const report = getMoveReport(ply);
  const container = q('#an-compare');
  if (!container || !move) return;
  destroyCompareBoards();
  const beforeFen = game.fens[ply - 1];
  const playedFen = game.fens[ply];
  const bestFen = bestFenFor(ply);
  const best = bestMoveFor(ply);
  const bestLine = report?.bestLineSan?.length ? report.bestLineSan : report?.bestSan ? [report.bestSan] : [];
  const evalPlayed = viewState.report.graph?.[ply];
  const evalBefore = viewState.report.graph?.[ply - 1];
  const meta = report?.classification ? CLASS_META[report.classification] : null;

  container.innerHTML = `<div class="card an-compare">
    <div class="an-compare-head">
      <div>
        <strong>Compare move ${Math.ceil(ply / 2)}${ply % 2 ? '.' : '...'} ${esc(move.san)}</strong>
        <span class="tiny faint">Position before the move. Gold arrow: played. Green arrow: engine's choice.</span>
      </div>
      <button class="icon-btn" id="an-compare-close" type="button" aria-label="Close comparison">${icon('x')}</button>
    </div>
    <div class="an-compare-grid">
      <div class="an-compare-col">
        <div class="an-compare-label"><span class="an-piece-dot ${move.color}"></span> You played <b>${esc(move.san)}</b> ${meta ? `<span class="an-class tone-${meta.tone}">${meta.symbol} ${meta.label}</span>` : ''}</div>
        <div class="an-compare-board" id="an-compare-played"></div>
        <div class="an-compare-eval">${evalPlayed ? formatScore(evalPlayed.c, evalPlayed.m) : '—'} <small>after the move</small></div>
      </div>
      <div class="an-compare-col">
        <div class="an-compare-label"><span class="an-piece-dot ${move.color}"></span> Engine <b>${esc(report?.bestSan || '—')}</b></div>
        <div class="an-compare-board" id="an-compare-best"></div>
        <div class="an-compare-eval">${evalBefore ? formatScore(evalBefore.c, evalBefore.m) : '—'} <small>before the move</small></div>
        ${bestLine.length ? `<div class="an-compare-line">${esc(bestLine.slice(0, 6).join(' '))}</div>` : ''}
      </div>
    </div>
    <p class="tiny faint an-compare-note">The engine line is the principal variation from the position before the move. It is not a guarantee of the final result.</p>
  </div>`;

  try {
    compareBoards.push(createMiniBoard(q('#an-compare-played'), playedFen, {
      orientation: viewState.orientation,
      theme: appRef.settings.boardTheme,
      pieceSet: appRef.settings.pieceSet,
      lastMove: { from: move.from, to: move.to }
    }));
    if (bestFen && best) {
      compareBoards.push(createMiniBoard(q('#an-compare-best'), bestFen, {
        orientation: viewState.orientation,
        theme: appRef.settings.boardTheme,
        pieceSet: appRef.settings.pieceSet,
        lastMove: { from: best.from, to: best.to },
        arrows: [{ from: best.from, to: best.to, color: 'accent' }]
      }));
    } else {
      const target = q('#an-compare-best');
      if (target) target.innerHTML = '<p class="tiny faint an-compare-missing">No engine move was available for this position.</p>';
    }
  } catch (error) {
    console.warn('Could not draw comparison boards', error);
  }

  q('#an-compare-close')?.addEventListener('click', closeCompare);
}

function closeCompare() {
  viewState.inspectPly = null;
  destroyCompareBoards();
  const container = q('#an-compare');
  if (container) container.innerHTML = '';
  updateBoard();
  updateMoveListCurrent();
  updateGraphCursor();
}

/* ------------------------------------------------------------------ */
/* Analysis run                                                        */
/* ------------------------------------------------------------------ */

async function runAnalysis() {
  const game = viewState.game;
  if (!game || viewState.analysing) return;
  if (!game.moves.length) {
    toast('This game has no moves to analyse.', 'warn');
    return;
  }
  viewState.analysing = true;
  viewState.error = null;
  viewState.progress = { done: 0, total: game.fens.length, etaMs: null };
  viewState.controller = new AbortController();
  setAnalysingUI(true);
  updateProgressUI(viewState.progress);

  try {
    const raw = await analysePositions(appRef, {
      fens: game.fens,
      preset: viewState.preset,
      signal: viewState.controller.signal,
      onProgress: (progress) => {
        viewState.progress = progress;
        updateProgressUI(progress);
      }
    });
    if (destroyed || viewState.mode !== 'workspace' || viewState.game !== game) return;
    const assessed = raw.positions.filter((position) => position?.assessed).length;
    if (raw.aborted && assessed === 0) {
      viewState.analysing = false;
      viewState.controller = null;
      setAnalysingUI(false);
      toast('Analysis stopped before any position was assessed.', 'info');
      return;
    }
    const opening = await recogniseOpening(game.sans, game.record);
    if (destroyed || viewState.mode !== 'workspace' || viewState.game !== game) return;
    const report = buildReport(game, raw, { playerColor: game.playerColor, opening });
    viewState.report = report;
    viewState.ply = clamp(viewState.ply, 0, game.moves.length);
    viewState.inspectPly = null;
    viewState.analysing = false;
    viewState.controller = null;
    viewState.progress = null;

    if (report.complete && game.record?.id) {
      saveAnalysis(appRef, game.record.id, report);
      evaluateAchievements(appRef);
      toast('Analysis complete and saved to this game.', 'success');
    } else if (report.complete) {
      toast('Analysis complete. Imported games are not saved to your history.', 'info');
    } else {
      toast('Analysis incomplete. Partial results are shown but not saved.', 'warn', { timeout: 5000 });
    }
    renderWorkspace();
  } catch (error) {
    if (destroyed || viewState.mode !== 'workspace' || viewState.game !== game) return;
    viewState.analysing = false;
    viewState.controller = null;
    viewState.progress = null;
    viewState.error = error?.message || 'Analysis failed.';
    setAnalysingUI(false);
    renderWorkspace();
    toast(`Analysis failed: ${viewState.error}`, 'error', { timeout: 7000 });
  }
}

function cancelAnalysis() {
  if (!viewState.analysing) return;
  viewState.controller?.abort();
  appRef.engine?.stopAnalysis();
  const title = q('#an-progress-title');
  const cancel = q('#an-cancel');
  if (title) title.textContent = 'Stopping…';
  if (cancel) cancel.disabled = true;
}

function setAnalysingUI(analysing) {
  const run = q('#an-run');
  if (run) {
    run.disabled = analysing || !viewState.game?.moves.length;
    run.innerHTML = `${icon('activity', { size: 15 })} ${analysing ? 'Analysing…' : viewState.report ? 'Re-analyse' : 'Analyse game'}`;
  }
  const progress = q('#an-progress');
  if (progress) progress.hidden = !analysing;
  qa('[data-preset]').forEach((button) => { button.disabled = analysing; });
  if (analysing && viewState.progress) updateProgressUI(viewState.progress);
}

function updateProgressUI(progress) {
  const bar = q('#an-progress-bar');
  const title = q('#an-progress-title');
  const eta = q('#an-progress-eta');
  const cancel = q('#an-cancel');
  if (!bar || !title) return;
  const done = progress?.done || 0;
  const total = progress?.total || viewState.game?.fens.length || 0;
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  bar.style.width = `${pct}%`;
  title.textContent = done >= total ? 'Building report…' : `Analysing position ${done} of ${total}`;
  if (eta) {
    if (progress?.etaMs != null && progress.etaMs > 0) eta.textContent = `about ${Math.max(1, Math.ceil(progress.etaMs / 1000))}s left`;
    else if (done >= total) eta.textContent = 'finishing';
    else eta.textContent = 'estimating time…';
  }
  if (cancel) cancel.disabled = false;
}

/* ------------------------------------------------------------------ */
/* Position report                                                     */
/* ------------------------------------------------------------------ */

function runPositionAnalysis(fen, preset = 'standard') {
  const token = Symbol('position-analysis');
  viewState = { ...freshState(), mode: 'position', positionFen: fen, positionPreset: preset, positionLoading: true, positionToken: token };
  renderPosition();
  analyseFenPosition(appRef, fen, preset)
    .then((result) => {
      if (destroyed || viewState.positionToken !== token || viewState.mode !== 'position') return;
      viewState.positionResult = result;
      viewState.positionLoading = false;
      viewState.positionError = null;
      renderPosition();
    })
    .catch((error) => {
      if (destroyed || viewState.positionToken !== token || viewState.mode !== 'position') return;
      viewState.positionLoading = false;
      viewState.positionError = error?.message || 'The engine could not analyse this position.';
      renderPosition();
      toast(`Position analysis failed: ${viewState.positionError}`, 'error', { timeout: 7000 });
    });
}

function renderPosition() {
  viewState.mode = 'position';
  destroyBoards();
  removeKeyHandler();
  const fen = viewState.positionFen;
  const result = viewState.positionResult;
  const loading = viewState.positionLoading;
  const error = viewState.positionError;
  const preset = viewState.positionPreset;
  const turn = (() => { try { return new Chess(fen).turn(); } catch { return 'w'; } })();

  rootEl.innerHTML = `
    <div class="an-workspace an-position">
      <div class="an-toolbar">
        <button class="btn btn-ghost btn-sm" id="an-pos-back" type="button">${icon('arrow-left', { size: 15 })} Back</button>
        <div class="an-title">
          <h2>Position report</h2>
          <div class="an-meta"><span>${turn === 'w' ? 'White' : 'Black'} to move</span><span>·</span><span class="mono">${esc(fen.slice(0, 42))}${fen.length > 42 ? '…' : ''}</span></div>
        </div>
        <div class="an-toolbar-actions">
          <select class="select an-pos-preset" id="an-pos-preset" aria-label="Search depth">
            ${Object.values(PRESETS).map((item) => `<option value="${item.id}" ${item.id === preset ? 'selected' : ''}>${item.label} · depth ${item.depth}</option>`).join('')}
          </select>
          <button class="btn btn-primary" id="an-pos-run" type="button" ${loading ? 'disabled' : ''}>${icon('activity', { size: 15 })} ${loading ? 'Analysing…' : 'Analyse deeper'}</button>
        </div>
      </div>
      <div class="an-layout an-position-layout">
        <section class="an-main">
          <div class="card an-board-card">
            <div class="an-board-wrap"><div id="an-pos-board"></div></div>
            <div class="an-controls">
              <button class="icon-btn" id="an-pos-flip" type="button" aria-label="Flip board" title="Flip board">${icon('flip')}</button>
              <button class="icon-btn" id="an-pos-copy" type="button" aria-label="Copy FEN" title="Copy FEN">${icon('copy')}</button>
            </div>
            <div class="an-caption">${loading ? 'Engine is searching…' : result?.terminal ? 'Terminal position' : 'Engine position report'}</div>
          </div>
        </section>
        <aside class="an-side card">
          <div class="an-side-body an-position-report">
            ${positionReportHTML(result, loading, error)}
          </div>
        </aside>
      </div>
    </div>`;

  try {
    positionBoard = new ChessBoard(q('#an-pos-board'), {
      fen,
      orientation: viewState.positionOrientation,
      theme: appRef.settings.boardTheme,
      pieceSet: appRef.settings.pieceSet,
      showCoords: appRef.settings.showCoords,
      animation: false,
      interactive: false
    });
    positionBoard.setPosition(fen, { checkSquare: checkSquareFor(fen), animate: false });
    if (result?.bestMove) {
      const parsed = parseUci(result.bestMove);
      if (parsed) positionBoard.setArrows([{ from: parsed.from, to: parsed.to, color: 'accent' }]);
    }
  } catch (error) {
    console.warn('Could not draw position board', error);
  }

  q('#an-pos-back')?.addEventListener('click', () => renderLanding());
  q('#an-pos-flip')?.addEventListener('click', () => {
    viewState.positionOrientation = viewState.positionOrientation === 'white' ? 'black' : 'white';
    renderPosition();
  });
  q('#an-pos-copy')?.addEventListener('click', async () => {
    const ok = await copyText(fen);
    toast(ok ? 'FEN copied.' : 'Could not copy the FEN.', ok ? 'success' : 'error');
  });
  q('#an-pos-run')?.addEventListener('click', () => {
    const nextPreset = q('#an-pos-preset')?.value || preset;
    runPositionAnalysis(fen, nextPreset);
  });
  q('#an-pos-preset')?.addEventListener('change', (event) => { viewState.positionPreset = event.target.value; });
  q('#an-pos-retry')?.addEventListener('click', () => runPositionAnalysis(fen, preset));
}

function positionReportHTML(result, loading, error) {
  if (loading) {
    return `<div class="an-loading">
      <div class="an-spinner"></div>
      <h3>Analysing position</h3>
      <p class="small muted">Stockfish is searching in a Web Worker. The evaluation appears when the search finishes.</p>
    </div>`;
  }
  if (error) {
    return `<div class="an-error an-error-block">
      <strong>Analysis failed</strong>
      <p>${esc(error)}</p>
      <button class="btn btn-sm btn-outline" id="an-pos-retry" type="button">Try again</button>
    </div>`;
  }
  if (!result) {
    return `<div class="an-cta"><p class="small muted">No result yet.</p></div>`;
  }
  const evalText = formatScore(result.scoreWhite, result.mateWhite);
  const win = winProbability(result.scoreWhite, result.mateWhite);
  const terminal = result.terminal;
  return `
    <div class="an-eval-big">
      <span class="an-eval-big-label">Evaluation</span>
      <strong>${evalText}</strong>
      <div class="an-eval-bar an-eval-bar-wide"><span style="width:${win.toFixed(1)}%"></span></div>
      <span class="tiny faint">White ${win.toFixed(0)}% win probability · ${esc(result.engine)}</span>
    </div>
    ${terminal ? `<div class="an-terminal">
      <span class="badge badge-warn">${esc(terminal.terminal)}</span>
      <p class="small muted">${terminal.terminal === 'checkmate' ? 'The game is over. There is no move to search.' : 'The position is drawn by the rules. There is no best move to search.'}</p>
    </div>` : ''}
    ${result.bestSan ? `<div class="an-best-line">
      <div class="an-section-title">Engine's best move</div>
      <div class="an-best-move">${esc(result.bestSan)}</div>
      ${result.lines?.[0]?.sanLine?.length ? `<p class="small muted">${esc(result.lines[0].sanLine.join(' '))}</p>` : ''}
    </div>` : ''}
    ${result.lines?.length ? `<div class="an-section-title">Top lines</div>
      <div class="an-line-list">
        ${result.lines.map((line, index) => `<div class="an-line">
          <span class="an-line-no">${index + 1}</span>
          <span class="an-line-eval">${esc(line.eval)}</span>
          <span class="an-line-san">${esc(line.sanLine.join(' ') || '—')}</span>
        </div>`).join('')}
      </div>` : ''}
    <div class="an-section-title">Position details</div>
    <div class="an-detail-grid">
      <div><span>Side to move</span><strong>${result.turn === 'w' ? 'White' : 'Black'}</strong></div>
      <div><span>Legal moves</span><strong>${result.legalMoves}</strong></div>
      <div><span>Check</span><strong>${result.inCheck ? 'Yes' : 'No'}</strong></div>
      <div><span>Material</span><strong>${result.material.white} – ${result.material.black}</strong></div>
      <div><span>Search depth</span><strong>${result.depth ?? '—'}</strong></div>
      <div><span>Engine</span><strong>${esc(result.engine)}</strong></div>
    </div>
    <p class="an-method">${METHOD_NOTE}</p>
    <p class="an-method">A position report has no move accuracy. Accuracy needs a game with moves.</p>`;
}

/* ------------------------------------------------------------------ */
/* Cleanup                                                             */
/* ------------------------------------------------------------------ */

function destroyCompareBoards() {
  compareBoards.forEach((item) => { try { item.destroy(); } catch { /* ignore */ } });
  compareBoards = [];
}

function destroyBoards() {
  if (board) { try { board.destroy(); } catch { /* ignore */ } board = null; }
  if (positionBoard) { try { positionBoard.destroy(); } catch { /* ignore */ } positionBoard = null; }
  miniBoards.forEach((item) => { try { item.destroy(); } catch { /* ignore */ } });
  miniBoards = [];
  destroyCompareBoards();
}

function destroy() {
  destroyed = true;
  if (viewState.analysing) {
    viewState.controller?.abort();
    try { appRef?.engine?.stopAnalysis(); } catch { /* ignore */ }
  }
  if (viewState.positionLoading) {
    try { appRef?.engine?.stopAnalysis(); } catch { /* ignore */ }
  }
  removeKeyHandler();
  destroyBoards();
  if (rootEl) rootEl.innerHTML = '';
  rootEl = null;
  appRef = null;
}

/* ------------------------------------------------------------------ */
/* Entry                                                               */
/* ------------------------------------------------------------------ */

function queryGameId() {
  const hash = location.hash || '';
  const queryIndex = hash.indexOf('?');
  if (queryIndex === -1) return null;
  const params = new URLSearchParams(hash.slice(queryIndex + 1));
  return params.get('id');
}

function render(root, app) {
  rootEl = root;
  appRef = app;
  destroyed = false;
  viewState = freshState();
  const id = app.pendingAnalysisGameId || queryGameId();
  if (id) {
    const record = app.state.games.find((game) => game.id === id);
    app.pendingAnalysisGameId = null;
    if (record) {
      openGame(record, { autoAnalyse: !record.analysis });
      if (queryGameId()) history.replaceState(null, '', '#/analysis');
      return;
    }
    toast('That game could not be found. Choose a game below.', 'warn');
  }
  renderLanding();
}

export default { render, destroy };
