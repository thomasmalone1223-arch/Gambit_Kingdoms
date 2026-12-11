// Endgame drills: play the technique against the engine, with theory and hints.
import { Chess } from '../../vendor/chess.js';
import { ChessBoard } from '../board.js';
import { ENDGAMES, ENDGAME_SOURCE } from '../../data/endgames.js';
import { icon } from '../icons.js';
import { playSound } from '../sound.js';
import { escapeHtml, PIECE_VALUES } from '../utils.js';

const CATEGORIES = [...new Set(ENDGAMES.map((d) => d.category))];
const sideName = (side) => (side === 'w' ? 'White' : 'Black');
const goalLabel = (goal) => (goal === 'win' ? 'Win' : goal === 'draw' ? 'Draw' : 'Promote');

function findKing(game, color) {
  const board = game.board();
  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const piece = board[rank][file];
      if (piece?.type === 'k' && piece.color === color) return `${'abcdefgh'[file]}${8 - rank}`;
    }
  }
  return null;
}

function uciOf(move) {
  return `${move.from}${move.to}${move.promotion || ''}`;
}

function applyUci(game, uci) {
  if (!uci || uci.length < 4) return null;
  try {
    return game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch {
    return null;
  }
}

export function createEndgameTrainer(root, app, { onProgress } = {}) {
  const bucket = app.state.training.endgames;
  bucket.byId = bucket.byId || {};
  let category = 'all';
  let list = [];
  let index = 0;
  let drill = null;
  let game = null;
  let board = null;
  let busy = false;
  let finished = false;
  let attemptCounted = false;
  let userMoves = 0;
  let feedback = null;
  let theoryOpen = false;
  let hint = null;
  let timer = null;
  let engineToken = 0;
  let engineNote = '';

  root.innerHTML = `
    <div class="training-toolbar">
      <div class="training-toolbar-group">
        <span class="training-toolbar-label">Category</span>
        <select class="select select-sm" id="end-category" aria-label="Filter endgame drills">
          <option value="all">All endgames</option>
          ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
        </select>
      </div>
      <div class="training-toolbar-spacer"></div>
      <div class="training-mini-stat" id="end-progress"></div>
      <button class="btn btn-sm btn-outline" id="end-random" type="button">${icon('sparkles', { size: 14 })}<span>Random</span></button>
    </div>
    <div class="training-layout">
      <div class="training-board-col">
        <div class="training-board-head">
          <div>
            <p class="training-kicker">Endgame drill</p>
            <h2 id="end-title">Drill</h2>
          </div>
          <div class="training-board-nav">
            <button class="icon-btn" id="end-prev" type="button" aria-label="Previous drill">${icon('chevron-left')}</button>
            <span class="training-counter" id="end-counter">1 / 1</span>
            <button class="icon-btn" id="end-next" type="button" aria-label="Next drill">${icon('chevron-right')}</button>
          </div>
        </div>
        <div class="training-board-badges" id="end-badges"></div>
        <div class="board-shell training-board-shell"><div id="end-board"></div></div>
        <div class="training-turn" id="end-turn"></div>
      </div>
      <aside class="training-side card">
        <div class="training-side-head">
          <div class="training-side-title">${icon('target', { size: 15 })}<span>Your task</span></div>
          <span class="badge badge-accent" id="end-goal">Win</span>
        </div>
        <div class="training-side-body" id="end-side"></div>
        <div class="training-side-foot">
          <button class="btn btn-sm btn-outline" id="end-hint" type="button">${icon('bulb', { size: 14 })}<span>Hint</span></button>
          <button class="btn btn-sm btn-ghost" id="end-theory" type="button">${icon('book-open', { size: 14 })}<span>Theory</span></button>
          <button class="btn btn-sm btn-ghost" id="end-reset" type="button">${icon('rotate-ccw', { size: 14 })}<span>Reset</span></button>
          <div class="spacer"></div>
          <button class="btn btn-sm btn-primary" id="end-next-2" type="button">Next ${icon('arrow-right', { size: 14 })}</button>
        </div>
      </aside>
    </div>
    <p class="training-attribution">${escapeHtml(ENDGAME_SOURCE.name)} · ${escapeHtml(ENDGAME_SOURCE.note)}</p>
  `;

  const $ = (sel) => root.querySelector(sel);
  const boardEl = $('#end-board');
  const sideEl = $('#end-side');
  const titleEl = $('#end-title');
  const badgesEl = $('#end-badges');
  const turnEl = $('#end-turn');
  const counterEl = $('#end-counter');
  const progressEl = $('#end-progress');
  const goalEl = $('#end-goal');
  const hintBtn = $('#end-hint');
  const theoryBtn = $('#end-theory');

  function refreshList() {
    list = ENDGAMES.filter((d) => category === 'all' || d.category === category);
    if (!list.length) list = ENDGAMES.slice();
    index = Math.min(index, list.length - 1);
  }

  function ensureAttempt() {
    if (attemptCounted || !drill) return;
    attemptCounted = true;
    bucket.attempts = (bucket.attempts || 0) + 1;
    const record = bucket.byId[drill.id] || { attempts: 0, solved: 0 };
    record.attempts += 1;
    record.lastAt = new Date().toISOString();
    bucket.byId[drill.id] = record;
    app.save();
    app.touchActivity('endgames');
    onProgress?.();
    renderProgress();
  }

  function renderProgress() {
    const attempts = Number(bucket.attempts || 0);
    const solved = Number(bucket.solved || 0);
    const solvedInList = list.filter((d) => bucket.byId[d.id]?.solved).length;
    const pct = list.length ? Math.round((solvedInList / list.length) * 100) : 0;
    progressEl.innerHTML = `<span class="training-mini-label">Drills solved</span><strong>${solved}</strong><span class="faint">/ ${attempts} attempts</span><div class="training-mini-bar"><span style="width:${pct}%"></span></div>`;
  }

  function renderBadges() {
    if (!drill) return;
    badgesEl.innerHTML = `
      <span class="badge badge-accent">${escapeHtml(drill.category)}</span>
      <span class="badge badge-outline">${goalLabel(drill.goal)}</span>
      <span class="badge badge-outline">${escapeHtml(sideName(game?.turn() || (drill.fen.split(' ')[1] === 'b' ? 'b' : 'w')))} to play</span>
      ${bucket.byId[drill.id]?.solved ? `<span class="badge badge-gold">${icon('check', { size: 11 })} Solved before</span>` : ''}
    `;
    titleEl.textContent = drill.title;
    goalEl.textContent = goalLabel(drill.goal);
    counterEl.textContent = `${index + 1} / ${list.length}`;
    const turn = finished ? 'Drill complete' : game?.turn() === drill.playerColor ? 'Your move' : 'Engine thinking…';
    turnEl.innerHTML = `<span class="turn-dot ${drill.playerColor === 'w' ? 'white' : 'black'}"></span><strong>${turn}</strong><span class="faint">· You play ${sideName(drill.playerColor)} · ${userMoves}/${drill.maxMoves} moves</span>`;
  }

  function renderSide() {
    if (!drill) return;
    const record = bucket.byId[drill.id] || {};
    const feedbackHtml = feedback ? `<div class="training-feedback ${feedback.type === 'success' ? 'is-success' : feedback.type === 'error' ? 'is-error' : 'is-info'}" role="status">${feedback.text}</div>` : '';
    const hintHtml = hint ? `<div class="training-hint"><strong>${icon('bulb', { size: 13 })} Hint</strong><p>${escapeHtml(hint)}</p></div>` : '';
    const theoryHtml = theoryOpen ? `<div class="training-explanation"><strong>${icon('book-open', { size: 13 })} Theory</strong><p>${escapeHtml(drill.theory)}</p></div>` : '';
    const engineHtml = engineNote ? `<div class="training-note">${escapeHtml(engineNote)}</div>` : '';
    sideEl.innerHTML = `
      <div class="training-task">
        <p class="training-question">${escapeHtml(drill.objective)}</p>
        <p class="training-sub">${drill.goal === 'draw' ? 'A draw is a successful result. Defend accurately.' : drill.goal === 'promote' ? 'Promote the pawn to complete the drill.' : 'Deliver checkmate to complete the drill.'}</p>
      </div>
      <div class="training-progress-line">
        <span>Move limit</span>
        <div class="progress thin"><span style="width:${Math.min(100, (userMoves / drill.maxMoves) * 100)}%"></span></div>
        <span class="faint">${userMoves}/${drill.maxMoves}</span>
      </div>
      ${feedbackHtml}
      ${hintHtml}
      ${theoryHtml}
      ${engineHtml}
      <div class="training-record">
        <span>${icon('chart', { size: 12 })} Your record for this drill</span>
        <strong>${record.solved ? 'Solved' : 'Not solved yet'}</strong>
        <span class="faint">${record.attempts || 0} attempt${(record.attempts || 0) === 1 ? '' : 's'}</span>
      </div>
      <div class="training-source">Source: ${escapeHtml(drill.source)}</div>
    `;
    hintBtn.disabled = finished || busy || game?.turn() !== drill.playerColor;
    theoryBtn.disabled = false;
    renderProgress();
  }

  function updateBoard(move) {
    board?.setPosition(game.fen(), {
      lastMove: move ? { from: move.from, to: move.to } : null,
      checkSquare: game.isCheck() ? findKing(game, game.turn()) : null,
      animate: app.settings.animation
    });
  }

  function finish(success, reason) {
    if (finished) return;
    ensureAttempt();
    finished = true;
    busy = false;
    board?.setInteractive(false);
    const record = bucket.byId[drill.id] || { attempts: 0, solved: 0 };
    if (success) {
      if (!record.solved) {
        bucket.solved = (bucket.solved || 0) + 1;
        record.solved = 1;
      }
      feedback = { type: 'success', text: reason };
      playSound('win');
    } else {
      feedback = { type: 'error', text: reason };
      playSound('lose');
    }
    bucket.byId[drill.id] = record;
    app.save();
    app.touchActivity('endgames');
    onProgress?.();
    renderBadges();
    renderSide();
  }

  function checkOutcome() {
    if (finished) return true;
    if (game.isCheckmate()) {
      const winner = game.turn() === 'w' ? 'b' : 'w';
      if (winner === drill.playerColor) finish(true, 'Checkmate. You completed the drill.');
      else finish(false, 'You were checkmated. Reset and try again.');
      return true;
    }
    if (game.isDraw()) {
      if (drill.goal === 'draw') finish(true, 'Draw achieved. The defence held.');
      else finish(false, 'The game is drawn. The winning or promotion goal was not reached.');
      return true;
    }
    if (drill.goal === 'promote') {
      const pawns = game.board().flat().filter((p) => p && p.type === 'p' && p.color === drill.playerColor);
      if (!pawns.length) {
        finish(false, 'The pawn is gone. Reset and try again.');
        return true;
      }
    }
    if (userMoves >= drill.maxMoves) {
      finish(false, `Move limit reached (${drill.maxMoves}). Reset and try a different plan.`);
      return true;
    }
    return false;
  }

  function fallbackDefence() {
    const moves = game.moves({ verbose: true });
    if (!moves.length) return null;
    const scored = moves.map((move) => {
      let score = Math.random() * 2;
      if (move.captured) score += (PIECE_VALUES[move.captured] || 0) * 10;
      if (move.san.includes('+')) score += 4;
      if (move.san.includes('#')) score += 100;
      const file = 'abcdefgh'.indexOf(move.to[0]);
      const rank = Number(move.to[1]);
      score += 3 - Math.abs(3.5 - file) - Math.abs(3.5 - rank);
      return { move, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored[0].move;
  }

  async function engineMove() {
    if (finished || !game || game.isGameOver()) return;
    const token = ++engineToken;
    busy = true;
    renderBadges();
    renderSide();
    let move = null;
    try {
      await app.ensureEngine();
      const result = await app.engine.analyse(game.fen(), { depth: 10, movetime: 450, multiPV: 1 });
      if (token !== engineToken) return;
      if (result?.bestMove) move = applyUci(game, result.bestMove);
      if (result?.bestMove && !move) {
        // The engine move was not legal in this position; use a legal reply.
        move = fallbackDefence();
      }
    } catch (error) {
      console.warn('Endgame engine move failed', error);
    }
    if (token !== engineToken) return;
    if (!move) {
      move = fallbackDefence();
      engineNote = 'The engine is unavailable. A simple legal defence is playing instead.';
    }
    if (!move) { busy = false; renderSide(); return; }
    playSound(move.captured ? 'capture' : move.san.includes('+') ? 'check' : 'move');
    updateBoard(move);
    busy = false;
    if (!checkOutcome()) {
      renderBadges();
      renderSide();
    }
  }

  function handleMove({ from, to, promotion }) {
    if (!drill || !game || busy || finished) return;
    if (game.turn() !== drill.playerColor) return;
    const legal = game.moves({ square: from, verbose: true }).find((m) => m.to === to && (!m.promotion || m.promotion === promotion));
    if (!legal) return;
    ensureAttempt();
    const move = game.move({ from, to, promotion: legal.promotion });
    if (!move) return;
    userMoves += 1;
    hint = null;
    playSound(move.captured ? 'capture' : move.san.includes('+') ? 'check' : move.promotion ? 'promote' : 'move');
    updateBoard(move);
    if (move.promotion && drill.goal === 'promote') {
      finish(true, `Promoted to a ${move.promotion === 'q' ? 'queen' : move.promotion === 'r' ? 'rook' : move.promotion === 'b' ? 'bishop' : 'knight'}. Drill complete.`);
      return;
    }
    if (checkOutcome()) return;
    busy = true;
    renderBadges();
    renderSide();
    timer = setTimeout(engineMove, 380);
  }

  async function showHint() {
    if (!drill || finished || busy || game.turn() !== drill.playerColor) return;
    hint = drill.hint;
    try {
      await app.ensureEngine();
      const result = await app.engine.analyse(game.fen(), { depth: 12, movetime: 700, multiPV: 1 });
      if (result?.bestMove) {
        const clone = new Chess(game.fen());
        const move = applyUci(clone, result.bestMove);
        if (move) {
          hint = `Try ${move.san}. ${drill.hint}`;
          board?.coachHint([move.from, move.to], [{ from: move.from, to: move.to, color: 'gold' }]);
        }
      }
    } catch (error) {
      console.warn('Hint engine failed', error);
    }
    renderSide();
  }

  function loadDrill() {
    clearTimeout(timer);
    engineToken += 1;
    drill = list[index];
    if (!drill) return;
    game = new Chess(drill.fen);
    userMoves = 0;
    busy = false;
    finished = false;
    attemptCounted = false;
    feedback = null;
    theoryOpen = false;
    hint = null;
    engineNote = '';
    board?.destroy();
    board = new ChessBoard(boardEl, {
      fen: drill.fen,
      orientation: drill.playerColor === 'w' ? 'white' : 'black',
      theme: app.settings.boardTheme,
      pieceSet: app.settings.pieceSet,
      showCoords: app.settings.showCoords,
      animation: app.settings.animation,
      interactive: true,
      movesFor: (square) => (busy || finished || game.turn() !== drill.playerColor ? [] : game.moves({ square, verbose: true })),
      onMove: handleMove
    });
    renderBadges();
    renderSide();
    if (game.turn() !== drill.playerColor) {
      timer = setTimeout(engineMove, 500);
    }
  }

  function moveIndex(delta) {
    if (!list.length) return;
    index = (index + delta + list.length) % list.length;
    loadDrill();
  }

  $('#end-category').addEventListener('change', (event) => {
    category = event.target.value;
    refreshList();
    index = 0;
    loadDrill();
  });
  $('#end-random').addEventListener('click', () => {
    if (!list.length) return;
    index = Math.floor(Math.random() * list.length);
    loadDrill();
  });
  $('#end-prev').addEventListener('click', () => moveIndex(-1));
  $('#end-next').addEventListener('click', () => moveIndex(1));
  $('#end-next-2').addEventListener('click', () => moveIndex(1));
  $('#end-reset').addEventListener('click', loadDrill);
  hintBtn.addEventListener('click', showHint);
  theoryBtn.addEventListener('click', () => {
    theoryOpen = !theoryOpen;
    renderSide();
  });

  refreshList();
  loadDrill();

  return {
    destroy() {
      clearTimeout(timer);
      engineToken += 1;
      board?.destroy();
      board = null;
    },
    refresh() {
      refreshList();
      loadDrill();
    }
  };
}
