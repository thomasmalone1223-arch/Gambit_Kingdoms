// Calculation training: commit to a move, then compare it with the engine and the reference line.
import { Chess } from '../../vendor/chess.js';
import { ChessBoard } from '../board.js';
import { CALCULATIONS, CALCULATION_SOURCE } from '../../data/calculation.js';
import { icon } from '../icons.js';
import { playSound } from '../sound.js';
import { escapeHtml, formatEval } from '../utils.js';

const sideName = (side) => (side === 'w' ? 'White' : 'Black');
const toUci = (move) => `${move.from}${move.to}${move.promotion || ''}`;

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

function pvToSan(fen, pv = [], limit = 6) {
  const game = new Chess(fen);
  const sans = [];
  for (const uci of pv.slice(0, limit)) {
    try {
      const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      if (!move) break;
      sans.push(move.san);
    } catch {
      break;
    }
  }
  return sans;
}

export function createCalculationTrainer(root, app, { onProgress } = {}) {
  const bucket = app.state.training.calculation;
  bucket.byId = bucket.byId || {};
  let list = CALCULATIONS.slice();
  let index = 0;
  let item = null;
  let game = null;
  let board = null;
  let userMove = null;
  let revealed = false;
  let busy = false;
  let attemptCounted = false;
  let feedback = null;
  let engineResult = null;
  let engineError = null;
  let hintShown = false;
  let timer = null;
  let token = 0;

  root.innerHTML = `
    <div class="training-toolbar">
      <div class="training-toolbar-group">
        <span class="training-toolbar-label">Position</span>
        <select class="select select-sm" id="calc-select" aria-label="Choose a calculation position"></select>
      </div>
      <div class="training-toolbar-spacer"></div>
      <div class="training-mini-stat" id="calc-progress"></div>
      <button class="btn btn-sm btn-outline" id="calc-random" type="button">${icon('sparkles', { size: 14 })}<span>Random</span></button>
    </div>
    <div class="training-layout">
      <div class="training-board-col">
        <div class="training-board-head">
          <div>
            <p class="training-kicker">Calculation</p>
            <h2 id="calc-title">Calculate the best continuation</h2>
          </div>
          <div class="training-board-nav">
            <button class="icon-btn" id="calc-prev" type="button" aria-label="Previous position">${icon('chevron-left')}</button>
            <span class="training-counter" id="calc-counter">1 / 1</span>
            <button class="icon-btn" id="calc-next" type="button" aria-label="Next position">${icon('chevron-right')}</button>
          </div>
        </div>
        <div class="training-board-badges" id="calc-badges"></div>
        <div class="board-shell training-board-shell"><div id="calc-board"></div></div>
        <div class="training-turn" id="calc-turn"></div>
      </div>
      <aside class="training-side card">
        <div class="training-side-head">
          <div class="training-side-title">${icon('brain', { size: 15 })}<span>Calculate first</span></div>
          <span class="badge badge-accent">Engine check</span>
        </div>
        <div class="training-side-body" id="calc-side"></div>
        <div class="training-side-foot">
          <button class="btn btn-sm btn-outline" id="calc-hint" type="button">${icon('bulb', { size: 14 })}<span>Hint</span></button>
          <button class="btn btn-sm btn-primary" id="calc-reveal" type="button" disabled>${icon('cpu', { size: 14 })}<span>Reveal answer</span></button>
          <button class="btn btn-sm btn-ghost" id="calc-retry" type="button">${icon('rotate-ccw', { size: 14 })}<span>Retry</span></button>
        </div>
      </aside>
    </div>
    <p class="training-attribution">Positions: ${escapeHtml(CALCULATION_SOURCE.name)} · ${escapeHtml(CALCULATION_SOURCE.licence)}. Live engine confirmation uses Stockfish when it is available.</p>
  `;

  const $ = (sel) => root.querySelector(sel);
  const boardEl = $('#calc-board');
  const sideEl = $('#calc-side');
  const titleEl = $('#calc-title');
  const badgesEl = $('#calc-badges');
  const turnEl = $('#calc-turn');
  const counterEl = $('#calc-counter');
  const progressEl = $('#calc-progress');
  const selectEl = $('#calc-select');
  const revealBtn = $('#calc-reveal');
  const hintBtn = $('#calc-hint');

  selectEl.innerHTML = list.map((c, i) => `<option value="${i}">Position ${i + 1} · Lichess ${c.rating}</option>`).join('');

  function ensureAttempt() {
    if (attemptCounted || !item) return;
    attemptCounted = true;
    bucket.attempts = (bucket.attempts || 0) + 1;
    const record = bucket.byId[item.id] || { attempts: 0, solved: 0 };
    record.attempts += 1;
    record.lastAt = new Date().toISOString();
    bucket.byId[item.id] = record;
    app.save();
    app.touchActivity('calculation');
    onProgress?.();
    renderProgress();
  }

  function renderProgress() {
    const attempts = Number(bucket.attempts || 0);
    const solved = Number(bucket.solved || 0);
    const solvedInList = list.filter((c) => bucket.byId[c.id]?.solved).length;
    const pct = list.length ? Math.round((solvedInList / list.length) * 100) : 0;
    progressEl.innerHTML = `<span class="training-mini-label">Solved</span><strong>${solved}</strong><span class="faint">/ ${attempts} attempts</span><div class="training-mini-bar"><span style="width:${pct}%"></span></div>`;
  }

  function renderBadges() {
    if (!item) return;
    badgesEl.innerHTML = `
      <span class="badge badge-accent">${escapeHtml(sideName(item.side))} to move</span>
      <span class="badge badge-outline">Lichess ${item.rating}</span>
      <span class="badge badge-outline">${escapeHtml(item.themes.slice(0, 2).join(' · '))}</span>
      ${bucket.byId[item.id]?.solved ? `<span class="badge badge-gold">${icon('check', { size: 11 })} Solved before</span>` : ''}
    `;
    titleEl.textContent = `Calculation ${index + 1}`;
    counterEl.textContent = `${index + 1} / ${list.length}`;
    turnEl.innerHTML = `<span class="turn-dot ${item.side === 'w' ? 'white' : 'black'}"></span><strong>${revealed ? 'Answer revealed' : userMove ? 'Your move is in' : `${sideName(item.side)} to move`}</strong><span class="faint">· Calculate before you reveal</span>`;
  }

  function renderSide() {
    if (!item) return;
    const record = bucket.byId[item.id] || {};
    const feedbackHtml = feedback ? `<div class="training-feedback ${feedback.type === 'success' ? 'is-success' : feedback.type === 'error' ? 'is-error' : 'is-info'}" role="status">${feedback.text}</div>` : '';
    const hintHtml = hintShown ? `<div class="training-hint"><strong>${icon('bulb', { size: 13 })} Hint</strong><p>${escapeHtml(item.hint)}</p></div>` : '';
    let engineHtml = '';
    if (busy) {
      engineHtml = `<div class="training-loading"><span class="spinner"></span><span>Engine is analysing…</span></div>`;
    } else if (engineResult) {
      const lines = engineResult.lines?.slice(0, 3) || [];
      const lineHtml = lines.map((line, i) => {
        const san = pvToSan(item.fen, line.pv, 6);
        return `<div class="calc-line"><span class="calc-rank">${i + 1}</span><b class="mono">${escapeHtml(san.join(' '))}</b><span class="calc-eval">${formatEval(line.scoreWhite, line.mateWhite)}</span></div>`;
      }).join('');
      engineHtml = `<div class="training-explanation">
        <strong>${icon('cpu', { size: 13 })} Engine answer</strong>
        <div class="calc-lines">${lineHtml || '<p class="faint">No engine line returned.</p>'}</div>
        <p class="tiny faint">Evaluation is from White’s point of view. It is an engine score, not a human rating.</p>
      </div>`;
    } else if (engineError) {
      engineHtml = `<div class="training-note">Live engine confirmation is unavailable. The stored reference line is shown below.</div>`;
    }
    const referenceHtml = revealed ? `<div class="training-explanation">
      <strong>${icon('book-open', { size: 13 })} Reference solution</strong>
      <p class="mono">${escapeHtml(item.solutionSan.join(' '))}</p>
      <p>${escapeHtml(item.explanation)}</p>
    </div>` : '';
    sideEl.innerHTML = `
      <div class="training-task">
        <p class="training-question">${revealed ? 'Compare your move with the answers.' : 'Calculate the best continuation.'}</p>
        <p class="training-sub">Play your move on the board. Then reveal the engine answer and compare. Do not move the pieces while you calculate.</p>
      </div>
      ${userMove ? `<div class="training-your-move"><span>Your move</span><b class="mono">${escapeHtml(userMove.san)}</b></div>` : ''}
      ${feedbackHtml}
      ${hintHtml}
      ${engineHtml}
      ${referenceHtml}
      <div class="training-record">
        <span>${icon('chart', { size: 12 })} Your record for this position</span>
        <strong>${record.solved ? 'Solved' : 'Not solved yet'}</strong>
        <span class="faint">${record.attempts || 0} attempt${(record.attempts || 0) === 1 ? '' : 's'}</span>
      </div>
      <div class="training-source">Source: <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.source)}</a></div>
    `;
    revealBtn.disabled = !userMove || busy || revealed;
    hintBtn.disabled = revealed;
    renderProgress();
  }

  function updateBoard(move) {
    board?.setPosition(game.fen(), {
      lastMove: move ? { from: move.from, to: move.to } : null,
      checkSquare: game.isCheck() ? findKing(game, game.turn()) : null,
      animate: app.settings.animation
    });
  }

  function handleMove({ from, to, promotion }) {
    if (!item || !game || busy || revealed) return;
    if (game.turn() !== item.side) return;
    const legal = game.moves({ square: from, verbose: true }).find((m) => m.to === to && (!m.promotion || m.promotion === promotion));
    if (!legal) return;
    const move = game.move({ from, to, promotion: legal.promotion });
    if (!move) return;
    userMove = move;
    playSound(move.captured ? 'capture' : move.san.includes('+') ? 'check' : 'move');
    updateBoard(move);
    board.setInteractive(false);
    feedback = { type: 'info', text: 'Your move is recorded. Reveal the engine answer when you are ready.' };
    renderBadges();
    renderSide();
  }

  async function reveal() {
    if (!item || !userMove || busy || revealed) return;
    ensureAttempt();
    busy = true;
    revealed = true;
    engineResult = null;
    engineError = null;
    feedback = null;
    renderBadges();
    renderSide();
    const current = ++token;
    try {
      await app.ensureEngine();
      const result = await app.engine.analyse(item.fen, { depth: 12, movetime: 1200, multiPV: 3 });
      if (current !== token) return;
      engineResult = result;
      const engineBest = result?.bestMove;
      const referenceBest = item.solutionUci[0];
      const userUci = toUci(userMove);
      const matchesReference = userUci === referenceBest;
      const matchesEngine = engineBest && userUci === engineBest;
      const record = bucket.byId[item.id] || { attempts: 0, solved: 0 };
      if (matchesReference || matchesEngine) {
        if (!record.solved) {
          bucket.solved = (bucket.solved || 0) + 1;
          record.solved = 1;
        }
        feedback = { type: 'success', text: `Correct. ${matchesReference ? 'Your move matches the reference solution.' : 'Your move matches the engine’s first choice.'}` };
        playSound('win');
      } else {
        feedback = { type: 'error', text: `Your move ${userMove.san} is not the first choice. Compare the lines below and try again.` };
        playSound('error');
      }
      bucket.byId[item.id] = record;
      app.save();
      app.touchActivity('calculation');
      onProgress?.();
    } catch (error) {
      if (current !== token) return;
      engineError = error;
      const record = bucket.byId[item.id] || { attempts: 0, solved: 0 };
      if (toUci(userMove) === item.solutionUci[0]) {
        if (!record.solved) {
          bucket.solved = (bucket.solved || 0) + 1;
          record.solved = 1;
        }
        feedback = { type: 'success', text: 'Your move matches the stored reference solution. Live engine confirmation was unavailable.' };
      } else {
        feedback = { type: 'error', text: 'Your move does not match the stored reference solution. Live engine confirmation was unavailable.' };
      }
      bucket.byId[item.id] = record;
      app.save();
      app.touchActivity('calculation');
      onProgress?.();
    } finally {
      if (current === token) {
        busy = false;
        renderBadges();
        renderSide();
      }
    }
  }

  function retry() {
    if (!item) return;
    token += 1;
    game = new Chess(item.fen);
    userMove = null;
    revealed = false;
    busy = false;
    attemptCounted = false;
    feedback = null;
    engineResult = null;
    engineError = null;
    hintShown = false;
    board?.destroy();
    board = new ChessBoard(boardEl, {
      fen: item.fen,
      orientation: item.side === 'w' ? 'white' : 'black',
      theme: app.settings.boardTheme,
      pieceSet: app.settings.pieceSet,
      showCoords: app.settings.showCoords,
      animation: app.settings.animation,
      interactive: true,
      movesFor: (square) => (busy || revealed || game.turn() !== item.side ? [] : game.moves({ square, verbose: true })),
      onMove: handleMove
    });
    renderBadges();
    renderSide();
  }

  function load() {
    clearTimeout(timer);
    token += 1;
    item = list[index];
    if (!item) return;
    selectEl.value = String(index);
    game = new Chess(item.fen);
    userMove = null;
    revealed = false;
    busy = false;
    attemptCounted = false;
    feedback = null;
    engineResult = null;
    engineError = null;
    hintShown = false;
    board?.destroy();
    board = new ChessBoard(boardEl, {
      fen: item.fen,
      orientation: item.side === 'w' ? 'white' : 'black',
      theme: app.settings.boardTheme,
      pieceSet: app.settings.pieceSet,
      showCoords: app.settings.showCoords,
      animation: app.settings.animation,
      interactive: true,
      movesFor: (square) => (busy || revealed || game.turn() !== item.side ? [] : game.moves({ square, verbose: true })),
      onMove: handleMove
    });
    renderBadges();
    renderSide();
  }

  function moveIndex(delta) {
    if (!list.length) return;
    index = (index + delta + list.length) % list.length;
    load();
  }

  selectEl.addEventListener('change', (event) => {
    index = Number(event.target.value) || 0;
    load();
  });
  $('#calc-random').addEventListener('click', () => {
    index = Math.floor(Math.random() * list.length);
    load();
  });
  $('#calc-prev').addEventListener('click', () => moveIndex(-1));
  $('#calc-next').addEventListener('click', () => moveIndex(1));
  revealBtn.addEventListener('click', reveal);
  $('#calc-retry').addEventListener('click', retry);
  hintBtn.addEventListener('click', () => {
    hintShown = true;
    renderSide();
  });

  load();

  return {
    destroy() {
      clearTimeout(timer);
      token += 1;
      board?.destroy();
      board = null;
    },
    refresh() {
      list = CALCULATIONS.slice();
      index = Math.min(index, list.length - 1);
      load();
    }
  };
}
