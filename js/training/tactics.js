// Tactical training: real Lichess puzzles, progressive difficulty, first-try tracking.
import { Chess } from '../../vendor/chess.js';
import { ChessBoard } from '../board.js';
import { PUZZLES, PUZZLE_SOURCE } from '../../data/puzzles.js';
import { icon } from '../icons.js';
import { playSound } from '../sound.js';
import { escapeHtml, fmtPercent } from '../utils.js';

const MOTIF_LABELS = [...new Set(PUZZLES.map((p) => p.motifLabel))].sort();
const sideName = (side) => (side === 'w' ? 'White' : 'Black');
const stars = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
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

export function createTacticsTrainer(root, app, { onProgress } = {}) {
  const bucket = app.state.training.tactics;
  bucket.byId = bucket.byId || {};
  let motif = 'all';
  let difficulty = 'all';
  let list = [];
  let index = 0;
  let puzzle = null;
  let game = null;
  let board = null;
  let step = 0;
  let busy = false;
  let solved = false;
  let revealed = false;
  let firstTry = true;
  let attemptCounted = false;
  let hintShown = false;
  let feedback = null;
  let timer = null;
  let sessionStreak = 0;
  let bestStreak = Number(bucket.bestStreak || 0);

  root.innerHTML = `
    <div class="training-toolbar">
      <div class="training-toolbar-group">
        <span class="training-toolbar-label">Motif</span>
        <select class="select select-sm" id="tac-motif" aria-label="Filter by motif">
          <option value="all">All motifs</option>
          ${MOTIF_LABELS.map((label) => `<option value="${escapeHtml(label)}">${escapeHtml(label)}</option>`).join('')}
        </select>
      </div>
      <div class="training-toolbar-group">
        <span class="training-toolbar-label">Level</span>
        <select class="select select-sm" id="tac-difficulty" aria-label="Filter by difficulty">
          <option value="all">All levels</option>
          ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}">Level ${n}</option>`).join('')}
        </select>
      </div>
      <div class="training-toolbar-spacer"></div>
      <div class="training-mini-stat" id="tac-progress"></div>
      <button class="btn btn-sm btn-outline" id="tac-random" type="button">${icon('sparkles', { size: 14 })}<span>Random</span></button>
    </div>
    <div class="training-layout">
      <div class="training-board-col">
        <div class="training-board-head">
          <div>
            <p class="training-kicker">Tactics</p>
            <h2 id="tac-title">Puzzle</h2>
          </div>
          <div class="training-board-nav">
            <button class="icon-btn" id="tac-prev" type="button" aria-label="Previous puzzle">${icon('chevron-left')}</button>
            <span class="training-counter" id="tac-counter">1 / 1</span>
            <button class="icon-btn" id="tac-next" type="button" aria-label="Next puzzle">${icon('chevron-right')}</button>
          </div>
        </div>
        <div class="training-board-badges" id="tac-badges"></div>
        <div class="board-shell training-board-shell"><div id="tac-board"></div></div>
        <div class="training-turn" id="tac-turn"></div>
      </div>
      <aside class="training-side card">
        <div class="training-side-head">
          <div class="training-side-title">${icon('target', { size: 15 })}<span>Your task</span></div>
          <span class="badge badge-accent" id="tac-objective">Win material</span>
        </div>
        <div class="training-side-body" id="tac-side"></div>
        <div class="training-side-foot">
          <button class="btn btn-sm btn-outline" id="tac-hint" type="button">${icon('bulb', { size: 14 })}<span>Hint</span></button>
          <button class="btn btn-sm btn-ghost" id="tac-reveal" type="button">${icon('eye', { size: 14 })}<span>Solution</span></button>
          <button class="btn btn-sm btn-ghost" id="tac-retry" type="button">${icon('rotate-ccw', { size: 14 })}<span>Retry</span></button>
          <div class="spacer"></div>
          <button class="btn btn-sm btn-primary" id="tac-next-2" type="button">Next ${icon('arrow-right', { size: 14 })}</button>
        </div>
      </aside>
    </div>
    <p class="training-attribution">Puzzles: ${escapeHtml(PUZZLE_SOURCE.name)} · ${escapeHtml(PUZZLE_SOURCE.licence)}. ${escapeHtml(PUZZLE_SOURCE.note)}</p>
  `;

  const $ = (sel) => root.querySelector(sel);
  const boardEl = $('#tac-board');
  const sideEl = $('#tac-side');
  const titleEl = $('#tac-title');
  const badgesEl = $('#tac-badges');
  const turnEl = $('#tac-turn');
  const counterEl = $('#tac-counter');
  const progressEl = $('#tac-progress');
  const objectiveEl = $('#tac-objective');
  const hintBtn = $('#tac-hint');
  const revealBtn = $('#tac-reveal');

  function refreshList() {
    list = PUZZLES.filter((p) => (motif === 'all' || p.motifLabel === motif) && (difficulty === 'all' || p.difficulty === Number(difficulty)));
    if (!list.length) list = PUZZLES.slice();
    index = Math.min(index, list.length - 1);
  }

  function ensureAttempt() {
    if (attemptCounted || !puzzle) return;
    attemptCounted = true;
    bucket.attempts = (bucket.attempts || 0) + 1;
    const record = bucket.byId[puzzle.id] || { attempts: 0, solved: 0 };
    record.attempts += 1;
    record.lastAt = new Date().toISOString();
    bucket.byId[puzzle.id] = record;
    app.save();
    app.touchActivity('tactics');
    onProgress?.();
    renderProgress();
  }

  function renderProgress() {
    const attempts = Number(bucket.attempts || 0);
    const solvedCount = Number(bucket.solved || 0);
    const firstTryCount = Number(bucket.firstTrySolved || 0);
    const solvedInList = list.filter((p) => bucket.byId[p.id]?.solved).length;
    const pct = list.length ? Math.round((solvedInList / list.length) * 100) : 0;
    progressEl.innerHTML = `<span class="training-mini-label">First-try solves</span><strong>${firstTryCount}</strong><span class="faint">/ ${solvedCount} solved · ${attempts} attempts</span><span class="training-streak">${icon('sparkles', { size: 12 })} ${sessionStreak} streak</span><div class="training-mini-bar"><span style="width:${pct}%"></span></div>`;
  }

  function renderBadges() {
    if (!puzzle) return;
    badgesEl.innerHTML = `
      <span class="badge badge-accent">${escapeHtml(puzzle.motifLabel)}</span>
      <span class="badge badge-outline" title="Difficulty level">${stars(puzzle.difficulty)}</span>
      <span class="badge badge-outline" title="Lichess puzzle rating, not your Elo">Lichess ${puzzle.rating}</span>
      ${bucket.byId[puzzle.id]?.solved ? `<span class="badge badge-gold">${icon('check', { size: 11 })} Solved before</span>` : ''}
    `;
    titleEl.textContent = puzzle.title;
    objectiveEl.textContent = puzzle.objective === 'checkmate' ? 'Deliver checkmate' : 'Win material';
    counterEl.textContent = `${index + 1} / ${list.length}`;
    turnEl.innerHTML = `<span class="turn-dot ${puzzle.side === 'w' ? 'white' : 'black'}"></span><strong>${sideName(puzzle.side)} to move</strong><span class="faint">· Opponent played ${escapeHtml(puzzle.setupSan)}</span>`;
  }

  function renderSide() {
    if (!puzzle) return;
    const userMoves = Math.ceil(puzzle.solutionUci.length / 2);
    const done = Math.min(userMoves, Math.ceil(step / 2));
    const dots = Array.from({ length: userMoves }, (_, i) => `<span class="training-dot ${i < done ? 'done' : i === done && !solved && !revealed ? 'current' : ''}"></span>`).join('');
    const record = bucket.byId[puzzle.id] || {};
    let feedbackHtml = '';
    if (feedback) {
      const cls = feedback.type === 'error' ? 'is-error' : feedback.type === 'success' ? 'is-success' : 'is-info';
      feedbackHtml = `<div class="training-feedback ${cls}" role="status">${feedback.text}</div>`;
    }
    const hintHtml = hintShown ? `<div class="training-hint"><strong>${icon('bulb', { size: 13 })} Hint</strong><p>${escapeHtml(puzzle.hint)}</p></div>` : '';
    const showExplanation = solved || revealed;
    const explanationHtml = showExplanation ? `
      <div class="training-explanation">
        <strong>${icon('book-open', { size: 13 })} Why it works</strong>
        <p>${escapeHtml(puzzle.explanation)}</p>
        <div class="training-line"><span>Reference line</span><b class="mono">${escapeHtml(puzzle.solutionSan.join(' '))}</b></div>
      </div>` : '';
    sideEl.innerHTML = `
      <div class="training-task">
        <p class="training-question">${solved ? 'Puzzle solved.' : revealed ? 'Solution shown.' : `Find the best move for ${sideName(puzzle.side)}.`}</p>
        <p class="training-sub">${escapeHtml(puzzle.teaching)}</p>
      </div>
      <div class="training-progress-line">
        <span>Line progress</span>
        <div class="training-dots">${dots}</div>
        <span class="faint">${done}/${userMoves}</span>
      </div>
      ${feedbackHtml}
      ${hintHtml}
      ${explanationHtml}
      <div class="training-record">
        <span>${icon('chart', { size: 12 })} Your record for this puzzle</span>
        <strong>${record.solved ? 'Solved' : 'Not solved yet'}</strong>
        <span class="faint">${record.attempts || 0} attempt${(record.attempts || 0) === 1 ? '' : 's'}</span>
      </div>
      <div class="training-source">Source: <a href="${escapeHtml(puzzle.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(puzzle.source)}</a></div>
    `;
    hintBtn.disabled = solved || revealed;
    revealBtn.disabled = solved || revealed;
    renderProgress();
  }

  function updateBoard(move) {
    board?.setPosition(game.fen(), {
      lastMove: move ? { from: move.from, to: move.to } : null,
      checkSquare: game.isCheck() ? findKing(game, game.turn()) : null,
      animate: app.settings.animation
    });
  }

  function finishSolved() {
    solved = true;
    busy = false;
    board?.setInteractive(false);
    const record = bucket.byId[puzzle.id] || { attempts: 0, solved: 0, firstTrySolved: 0 };
    const wasSolved = Boolean(record.solved);
    if (!wasSolved) {
      bucket.solved = (bucket.solved || 0) + 1;
      record.solved = 1;
    }
    const earnedFirstTry = firstTry && !revealed && !hintShown;
    if (earnedFirstTry) {
      if (!record.firstTrySolved) {
        bucket.firstTrySolved = (bucket.firstTrySolved || 0) + 1;
        record.firstTrySolved = 1;
      }
      sessionStreak += 1;
      bestStreak = Math.max(bestStreak, sessionStreak);
      bucket.bestStreak = bestStreak;
      feedback = { type: 'success', text: wasSolved ? 'Correct. You solved this puzzle before; this run was first try.' : 'Correct. First-try solve without hints.' };
      playSound('win');
    } else {
      sessionStreak = 0;
      feedback = { type: 'info', text: 'Puzzle complete. A hint, retry or wrong move was used, so this is not counted as a first-try solve.' };
      playSound('move');
    }
    bucket.byId[puzzle.id] = record;
    app.save();
    app.touchActivity('tactics');
    onProgress?.();
    renderBadges();
    renderSide();
  }

  function playReply() {
    if (!puzzle || solved || revealed) return;
    const uci = puzzle.solutionUci[step];
    if (!uci) { finishSolved(); return; }
    const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (!move) { busy = false; renderSide(); return; }
    step += 1;
    playSound(move.captured ? 'capture' : 'move');
    updateBoard(move);
    busy = false;
    if (step >= puzzle.solutionUci.length) finishSolved();
    else renderSide();
  }

  function handleMove({ from, to, promotion }) {
    if (!puzzle || !game || busy || solved || revealed) return;
    if (game.turn() !== puzzle.side) return;
    const legal = game.moves({ square: from, verbose: true }).find((m) => m.to === to && (!m.promotion || m.promotion === promotion));
    if (!legal) return;
    const uci = toUci(legal);
    const expected = puzzle.solutionUci[step];
    ensureAttempt();
    if (uci !== expected) {
      firstTry = false;
      sessionStreak = 0;
      feedback = { type: 'error', text: `You played ${legal.san}. That is legal, but it is not the reference move. Look for a forcing move and try again.` };
      playSound('error');
      boardEl.classList.add('shake');
      setTimeout(() => boardEl.classList.remove('shake'), 420);
      renderSide();
      return;
    }
    const move = game.move({ from, to, promotion: legal.promotion });
    if (!move) return;
    step += 1;
    playSound(move.captured ? 'capture' : move.san.includes('+') ? 'check' : 'move');
    updateBoard(move);
    feedback = null;
    if (step >= puzzle.solutionUci.length) {
      finishSolved();
      return;
    }
    busy = true;
    renderSide();
    timer = setTimeout(playReply, 520);
  }

  function revealSolution() {
    if (!puzzle || solved || revealed) return;
    ensureAttempt();
    firstTry = false;
    revealed = true;
    busy = true;
    board?.setInteractive(false);
    feedback = { type: 'info', text: 'The reference line is playing on the board. Study the idea, then try the next puzzle.' };
    renderSide();
    const playNext = () => {
      if (!revealed) return;
      const uci = puzzle.solutionUci[step];
      if (!uci) { busy = false; renderSide(); return; }
      const move = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      if (!move) { busy = false; renderSide(); return; }
      step += 1;
      playSound(move.captured ? 'capture' : 'move');
      updateBoard(move);
      renderSide();
      timer = setTimeout(playNext, 620);
    };
    timer = setTimeout(playNext, 300);
  }

  function retry() {
    if (!puzzle) return;
    clearTimeout(timer);
    game = new Chess(puzzle.fen);
    step = 0;
    busy = false;
    solved = false;
    revealed = false;
    firstTry = false;
    feedback = null;
    hintShown = false;
    board?.destroy();
    board = new ChessBoard(boardEl, {
      fen: puzzle.fen,
      orientation: puzzle.side === 'w' ? 'white' : 'black',
      theme: app.settings.boardTheme,
      pieceSet: app.settings.pieceSet,
      showCoords: app.settings.showCoords,
      animation: app.settings.animation,
      interactive: true,
      movesFor: (square) => (busy || solved || revealed || game.turn() !== puzzle.side ? [] : game.moves({ square, verbose: true })),
      onMove: handleMove
    });
    renderBadges();
    renderSide();
  }

  function loadPuzzle() {
    clearTimeout(timer);
    puzzle = list[index];
    if (!puzzle) return;
    step = 0;
    busy = false;
    solved = false;
    revealed = false;
    firstTry = true;
    attemptCounted = false;
    hintShown = false;
    feedback = null;
    game = new Chess(puzzle.fen);
    board?.destroy();
    board = new ChessBoard(boardEl, {
      fen: puzzle.fen,
      orientation: puzzle.side === 'w' ? 'white' : 'black',
      theme: app.settings.boardTheme,
      pieceSet: app.settings.pieceSet,
      showCoords: app.settings.showCoords,
      animation: app.settings.animation,
      interactive: true,
      movesFor: (square) => (busy || solved || revealed || game.turn() !== puzzle.side ? [] : game.moves({ square, verbose: true })),
      onMove: handleMove
    });
    renderBadges();
    renderSide();
  }

  function moveIndex(delta) {
    if (!list.length) return;
    index = (index + delta + list.length) % list.length;
    loadPuzzle();
  }

  $('#tac-motif').addEventListener('change', (event) => {
    motif = event.target.value;
    refreshList();
    index = 0;
    loadPuzzle();
  });
  $('#tac-difficulty').addEventListener('change', (event) => {
    difficulty = event.target.value;
    refreshList();
    index = 0;
    loadPuzzle();
  });
  $('#tac-random').addEventListener('click', () => {
    if (!list.length) return;
    index = Math.floor(Math.random() * list.length);
    loadPuzzle();
  });
  $('#tac-prev').addEventListener('click', () => moveIndex(-1));
  $('#tac-next').addEventListener('click', () => moveIndex(1));
  $('#tac-next-2').addEventListener('click', () => moveIndex(1));
  hintBtn.addEventListener('click', () => {
    hintShown = true;
    firstTry = false;
    if (puzzle) {
      const from = puzzle.solutionUci[0]?.slice(0, 2);
      if (from) board?.coachHint([from]);
    }
    renderSide();
  });
  revealBtn.addEventListener('click', revealSolution);
  $('#tac-retry').addEventListener('click', retry);

  refreshList();
  loadPuzzle();

  return {
    destroy() {
      clearTimeout(timer);
      board?.destroy();
      board = null;
    },
    refresh() {
      refreshList();
      loadPuzzle();
    }
  };
}
