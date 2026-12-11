// Blunder prevention: spot hanging pieces, threats, unsafe kings and mate threats.
import { Chess } from '../../vendor/chess.js';
import { ChessBoard } from '../board.js';
import { BLUNDERS, BLUNDER_SOURCE } from '../../data/blunders.js';
import { icon } from '../icons.js';
import { playSound } from '../sound.js';
import { escapeHtml } from '../utils.js';

const CATEGORIES = [...new Set(BLUNDERS.map((b) => b.category))];
const sideName = (side) => (side === 'w' ? 'White' : 'Black');
const HINTS = {
  'Hanging pieces': 'Scan for pieces that are attacked and not defended.',
  'Checkmate threats': 'Look for checks that cover every escape square.',
  'Opponent threats': 'Find the opponent’s threat first, then parry it.',
  'King safety': 'Check the squares around your king.'
};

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

export function createBlunderTrainer(root, app, { onProgress } = {}) {
  const bucket = app.state.training.blunders;
  bucket.byId = bucket.byId || {};
  let category = 'all';
  let list = [];
  let index = 0;
  let item = null;
  let game = null;
  let board = null;
  let answered = false;
  let correct = false;
  let firstTry = true;
  let attemptCounted = false;
  let feedback = null;
  let hintShown = false;
  let selected = null;

  root.innerHTML = `
    <div class="training-toolbar">
      <div class="training-toolbar-group">
        <span class="training-toolbar-label">Focus</span>
        <select class="select select-sm" id="blu-category" aria-label="Filter blunder exercises">
          <option value="all">All exercises</option>
          ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
        </select>
      </div>
      <div class="training-toolbar-spacer"></div>
      <div class="training-mini-stat" id="blu-progress"></div>
      <button class="btn btn-sm btn-outline" id="blu-random" type="button">${icon('sparkles', { size: 14 })}<span>Random</span></button>
    </div>
    <div class="training-layout">
      <div class="training-board-col">
        <div class="training-board-head">
          <div>
            <p class="training-kicker">Blunder prevention</p>
            <h2 id="blu-title">Spot the danger</h2>
          </div>
          <div class="training-board-nav">
            <button class="icon-btn" id="blu-prev" type="button" aria-label="Previous exercise">${icon('chevron-left')}</button>
            <span class="training-counter" id="blu-counter">1 / 1</span>
            <button class="icon-btn" id="blu-next" type="button" aria-label="Next exercise">${icon('chevron-right')}</button>
          </div>
        </div>
        <div class="training-board-badges" id="blu-badges"></div>
        <div class="board-shell training-board-shell"><div id="blu-board"></div></div>
        <div class="training-turn" id="blu-turn"></div>
      </div>
      <aside class="training-side card">
        <div class="training-side-head">
          <div class="training-side-title">${icon('shield', { size: 15 })}<span>Spot the danger</span></div>
          <span class="badge badge-accent" id="blu-category-badge">Focus</span>
        </div>
        <div class="training-side-body" id="blu-side"></div>
        <div class="training-side-foot">
          <button class="btn btn-sm btn-outline" id="blu-hint" type="button">${icon('bulb', { size: 14 })}<span>Hint</span></button>
          <button class="btn btn-sm btn-ghost" id="blu-retry" type="button">${icon('rotate-ccw', { size: 14 })}<span>Retry</span></button>
          <div class="spacer"></div>
          <button class="btn btn-sm btn-primary" id="blu-next-2" type="button">Next ${icon('arrow-right', { size: 14 })}</button>
        </div>
      </aside>
    </div>
    <p class="training-attribution">Exercises: ${escapeHtml(BLUNDER_SOURCE.name)} · ${escapeHtml(BLUNDER_SOURCE.licence)}. Answers come from the reference solution.</p>
  `;

  const $ = (sel) => root.querySelector(sel);
  const boardEl = $('#blu-board');
  const sideEl = $('#blu-side');
  const titleEl = $('#blu-title');
  const badgesEl = $('#blu-badges');
  const turnEl = $('#blu-turn');
  const counterEl = $('#blu-counter');
  const progressEl = $('#blu-progress');
  const categoryBadge = $('#blu-category-badge');
  const hintBtn = $('#blu-hint');

  function refreshList() {
    list = BLUNDERS.filter((b) => category === 'all' || b.category === category);
    if (!list.length) list = BLUNDERS.slice();
    index = Math.min(index, list.length - 1);
  }

  function ensureAttempt() {
    if (attemptCounted || !item) return;
    attemptCounted = true;
    bucket.attempts = (bucket.attempts || 0) + 1;
    const record = bucket.byId[item.id] || { attempts: 0, solved: 0 };
    record.attempts += 1;
    record.lastAt = new Date().toISOString();
    bucket.byId[item.id] = record;
    app.save();
    app.touchActivity('blunders');
    onProgress?.();
    renderProgress();
  }

  function renderProgress() {
    const attempts = Number(bucket.attempts || 0);
    const solved = Number(bucket.solved || 0);
    const firstTryCount = Number(bucket.firstTrySolved || 0);
    const solvedInList = list.filter((b) => bucket.byId[b.id]?.solved).length;
    const pct = list.length ? Math.round((solvedInList / list.length) * 100) : 0;
    progressEl.innerHTML = `<span class="training-mini-label">First-try answers</span><strong>${firstTryCount}</strong><span class="faint">/ ${solved} solved · ${attempts} attempts</span><div class="training-mini-bar"><span style="width:${pct}%"></span></div>`;
  }

  function renderBadges() {
    if (!item) return;
    badgesEl.innerHTML = `
      <span class="badge badge-accent">${escapeHtml(item.category)}</span>
      <span class="badge badge-outline">${escapeHtml(sideName(item.side))} to move</span>
      <span class="badge badge-outline">Lichess ${item.rating}</span>
      ${bucket.byId[item.id]?.solved ? `<span class="badge badge-gold">${icon('check', { size: 11 })} Solved before</span>` : ''}
    `;
    titleEl.textContent = item.category;
    categoryBadge.textContent = item.category;
    counterEl.textContent = `${index + 1} / ${list.length}`;
    turnEl.innerHTML = `<span class="turn-dot ${item.side === 'w' ? 'white' : 'black'}"></span><strong>${answered ? 'Answer shown' : item.type === 'square' ? 'Click a square' : 'Choose an answer'}</strong><span class="faint">· ${sideName(item.side)} to move</span>`;
  }

  function renderSide() {
    if (!item) return;
    const record = bucket.byId[item.id] || {};
    const feedbackHtml = feedback ? `<div class="training-feedback ${feedback.type === 'success' ? 'is-success' : feedback.type === 'error' ? 'is-error' : 'is-info'}" role="status">${feedback.text}</div>` : '';
    const hintHtml = hintShown ? `<div class="training-hint"><strong>${icon('bulb', { size: 13 })} Hint</strong><p>${escapeHtml(HINTS[item.category] || 'Look for the most forcing threat.')}</p></div>` : '';
    const optionsHtml = item.type === 'choice' ? `<div class="answer-options" role="group" aria-label="Answer options">
      ${item.options.map((option, i) => `<button class="answer-option ${answered && option.uci === item.correctUci ? 'is-correct' : ''} ${answered && selected === option.uci && option.uci !== item.correctUci ? 'is-wrong' : ''}" data-uci="${escapeHtml(option.uci)}" type="button" ${answered ? 'disabled' : ''}>
        <span class="answer-letter">${String.fromCharCode(65 + i)}</span><span class="mono">${escapeHtml(option.san)}</span>
      </button>`).join('')}
    </div>` : `<div class="training-click-hint">${icon('mouse-pointer', { size: 14 })} Click the piece on the board.</div>`;
    const explanationHtml = answered ? `<div class="training-explanation">
      <strong>${icon('book-open', { size: 13 })} Explanation</strong>
      <p>${escapeHtml(item.explanation)}</p>
      <div class="training-line"><span>Reference line</span><b class="mono">${escapeHtml(item.solutionSan.join(' '))}</b></div>
    </div>` : '';
    sideEl.innerHTML = `
      <div class="training-task">
        <p class="training-question">${escapeHtml(item.question)}</p>
        <p class="training-sub">${item.type === 'square' ? 'Click the piece you would take or the square you would use.' : 'Choose the move that solves the problem.'}</p>
      </div>
      ${optionsHtml}
      ${feedbackHtml}
      ${hintHtml}
      ${explanationHtml}
      <div class="training-record">
        <span>${icon('chart', { size: 12 })} Your record for this exercise</span>
        <strong>${record.solved ? 'Solved' : 'Not solved yet'}</strong>
        <span class="faint">${record.attempts || 0} attempt${(record.attempts || 0) === 1 ? '' : 's'}</span>
      </div>
      <div class="training-source">Source: <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.source)}</a></div>
    `;
    hintBtn.disabled = answered;
    renderProgress();
  }

  function highlightAnswer() {
    if (!item) return;
    if (item.type === 'square') {
      board?.coachHint([item.answerSquare]);
      return;
    }
    const clone = new Chess(item.fen);
    const move = clone.move({ from: item.correctUci.slice(0, 2), to: item.correctUci.slice(2, 4), promotion: item.correctUci[4] });
    if (move) board?.coachHint([move.from, move.to], [{ from: move.from, to: move.to, color: 'gold' }]);
  }

  function answer(value) {
    if (!item || answered) return;
    ensureAttempt();
    answered = true;
    selected = value;
    const isCorrect = item.type === 'square' ? value === item.answerSquare : value === item.correctUci;
    correct = isCorrect;
    if (isCorrect) {
      const record = bucket.byId[item.id] || { attempts: 0, solved: 0, firstTrySolved: 0 };
      if (!record.solved) {
        bucket.solved = (bucket.solved || 0) + 1;
        record.solved = 1;
      }
      const earnedFirstTry = firstTry && !hintShown;
      if (earnedFirstTry && !record.firstTrySolved) {
        bucket.firstTrySolved = (bucket.firstTrySolved || 0) + 1;
        record.firstTrySolved = 1;
      }
      bucket.byId[item.id] = record;
      feedback = { type: 'success', text: earnedFirstTry ? 'Correct. You spotted the danger on the first try.' : 'Correct. You found it after a retry or hint.' };
      playSound('win');
      app.save();
      onProgress?.();
    } else {
      firstTry = false;
      feedback = { type: 'error', text: item.type === 'square' ? 'That is not the piece you can win. The correct square is highlighted.' : 'That move does not solve the problem. The correct move is highlighted.' };
      playSound('error');
    }
    highlightAnswer();
    renderBadges();
    renderSide();
  }

  function onBoardPointer(event) {
    if (!item || item.type !== 'square' || answered) return;
    event.preventDefault();
    event.stopPropagation();
    const square = board?.squareFromPoint(event.clientX, event.clientY);
    if (square) answer(square);
  }

  function retry() {
    if (!item) return;
    answered = false;
    correct = false;
    firstTry = false;
    attemptCounted = false;
    feedback = null;
    hintShown = false;
    selected = null;
    board?.clearHints();
    renderBadges();
    renderSide();
  }

  function load() {
    item = list[index];
    if (!item) return;
    game = new Chess(item.fen);
    answered = false;
    correct = false;
    firstTry = true;
    attemptCounted = false;
    feedback = null;
    hintShown = false;
    selected = null;
    board?.destroy();
    board = new ChessBoard(boardEl, {
      fen: item.fen,
      orientation: item.side === 'w' ? 'white' : 'black',
      theme: app.settings.boardTheme,
      pieceSet: app.settings.pieceSet,
      showCoords: app.settings.showCoords,
      animation: app.settings.animation,
      interactive: false
    });
    renderBadges();
    renderSide();
  }

  function moveIndex(delta) {
    if (!list.length) return;
    index = (index + delta + list.length) % list.length;
    load();
  }

  $('#blu-category').addEventListener('change', (event) => {
    category = event.target.value;
    refreshList();
    index = 0;
    load();
  });
  $('#blu-random').addEventListener('click', () => {
    index = Math.floor(Math.random() * list.length);
    load();
  });
  $('#blu-prev').addEventListener('click', () => moveIndex(-1));
  $('#blu-next').addEventListener('click', () => moveIndex(1));
  $('#blu-next-2').addEventListener('click', () => moveIndex(1));
  $('#blu-retry').addEventListener('click', retry);
  hintBtn.addEventListener('click', () => {
    hintShown = true;
    firstTry = false;
    renderSide();
  });
  sideEl.addEventListener('click', (event) => {
    const button = event.target.closest('.answer-option');
    if (button && !answered) answer(button.dataset.uci);
  });

  boardEl.classList.add('blunder-board');
  boardEl.addEventListener('pointerdown', onBoardPointer, true);
  refreshList();
  load();

  return {
    destroy() {
      boardEl.removeEventListener('pointerdown', onBoardPointer, true);
      board?.destroy();
      board = null;
    },
    refresh() {
      refreshList();
      load();
    }
  };
}
