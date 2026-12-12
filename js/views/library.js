// Chess library: lessons, diagrams, step-through examples and famous games.
import { Chess } from '../../vendor/chess.js';
import { ChessBoard } from '../board.js';
import { icon } from '../icons.js';
import {
  CATEGORIES, LESSONS, SOURCES, getLesson, lessonsByCategory, categoryById
} from '../../data/library.js';
import { escapeHtml, fmtNumber } from '../utils.js';
import { toast } from '../ui.js';
import { GUIDED_LESSONS, openGuidedLesson, guidedCompleted } from '../guided-lessons.js';

let rootEl = null;
let appRef = null;
let board = null;
let currentLesson = null;
let currentGame = null;
let steps = [];
let stepIndex = 0;
let autoplay = null;
let category = 'all';
let query = '';
let destroyed = false;

const byId = (id) => document.getElementById(id);

export default {
  render(root, app) {
    rootEl = root;
    appRef = app;
    destroyed = false;
    currentLesson = null;
    currentGame = null;
    board = null;
    stepIndex = 0;
    stopAutoplay();
    renderList();
  },
  destroy() {
    destroyed = true;
    stopAutoplay();
    board?.destroy();
    board = null;
    rootEl = null;
    appRef = null;
    currentLesson = null;
    currentGame = null;
  }
};

/* ------------------------------------------------------------------ */
/* Library index                                                       */
/* ------------------------------------------------------------------ */

function readSet() {
  const read = appRef.state.study?.read;
  return new Set(Array.isArray(read) ? read : []);
}

function renderList() {
  if (!rootEl) return;
  const read = readSet();
  const filtered = filterLessons();
  const total = LESSONS.length;
  const readCount = [...read].filter((id) => getLesson(id)).length;
  const percent = total ? (readCount / total) * 100 : 0;
  const nextLesson = LESSONS.find((lesson) => !read.has(lesson.id));
  const showGuided = category === 'all' && !query.trim();
  const guidedDone = GUIDED_LESSONS.filter((lesson) => guidedCompleted(appRef, lesson.id)).length;

  rootEl.innerHTML = `
    <section class="library-hero">
      <div class="library-hero-copy">
        <span class="eyebrow">${icon('book-open', { size: 13 })} The chess library</span>
        <h2 class="display">Understand the idea, <em>not just the move.</em></h2>
        <p class="lead">Rules, plans, structures, tactics, endgames, traps and complete classic games. Every diagram and line is a real, playable position.</p>
        <div class="library-progress">
          <div class="library-progress-copy"><strong>${readCount}</strong><span>of ${total} lessons read</span></div>
          <div class="progress"><span style="width:${percent}%"></span></div>
          <span class="tiny faint">${Math.round(percent)}%</span>
        </div>
        ${nextLesson ? `<button class="btn btn-primary mt-2" id="lib-continue">${icon('play', { size: 15 })} Continue: ${escapeHtml(nextLesson.title)}</button>` : ''}
      </div>
      <div class="library-hero-art" aria-hidden="true">
        <img src="assets/pieces/${appRef.settings.pieceSet}/wQ.svg" alt="">
        <img src="assets/pieces/${appRef.settings.pieceSet}/wN.svg" alt="">
        <img src="assets/pieces/${appRef.settings.pieceSet}/bK.svg" alt="">
        <img src="assets/pieces/${appRef.settings.pieceSet}/wB.svg" alt="">
      </div>
    </section>

    <div class="library-toolbar">
      <div class="search-field"><span data-lib-search>${icon('search')}</span><input class="input" id="lib-search" type="search" placeholder="Search lessons, ideas or tags…" value="${escapeHtml(query)}" aria-label="Search the library"></div>
      <div class="library-count">${filtered.length} ${filtered.length === 1 ? 'lesson' : 'lessons'}</div>
    </div>

    <div class="library-categories" id="lib-categories" role="tablist" aria-label="Library categories">
      <button class="lib-chip ${category === 'all' ? 'active' : ''}" data-category="all" role="tab" aria-selected="${category === 'all'}">${icon('grid', { size: 14 })} All <span>${total}</span></button>
      ${CATEGORIES.map((cat) => {
        const count = lessonsByCategory(cat.id).length;
        return `<button class="lib-chip ${category === cat.id ? 'active' : ''}" data-category="${cat.id}" role="tab" aria-selected="${category === cat.id}">${icon(cat.icon, { size: 14 })} ${escapeHtml(cat.short)} <span>${count}</span></button>`;
      }).join('')}
    </div>

    ${showGuided ? `<section class="guided-section">
      <div class="guided-head">
        <div>
          <span class="eyebrow">${icon('graduation-cap', { size: 12 })} Learn by moving</span>
          <h2>Guided lessons</h2>
          <p>You play the move, the board answers, and the idea is explained.</p>
        </div>
        <span class="badge badge-outline">${guidedDone} / ${GUIDED_LESSONS.length} complete</span>
      </div>
      <div class="guided-grid">
        ${GUIDED_LESSONS.map((lesson) => {
          const done = guidedCompleted(appRef, lesson.id);
          return `<button class="guided-card ${done ? 'done' : ''}" data-guided="${escapeHtml(lesson.id)}" type="button">
            <div class="guided-card-top">
              <span class="guided-card-icon">${icon(lesson.icon, { size: 15 })}</span>
              ${done ? `<span class="done-mark">${icon('check-circle', { size: 14 })}</span>` : `<span class="tiny faint">+25 XP</span>`}
            </div>
            <h3>${escapeHtml(lesson.title)}</h3>
            <p>${escapeHtml(lesson.blurb)}</p>
            <div class="guided-card-foot"><span>${escapeHtml(lesson.category)}</span><span>${lesson.steps.length} move${lesson.steps.length === 1 ? '' : 's'}</span></div>
          </button>`;
        }).join('')}
      </div>
    </section>` : ''}

    ${filtered.length ? `<div class="library-grid">
      ${filtered.map((lesson) => lessonCard(lesson, read)).join('')}
    </div>` : `<div class="card pad"><div class="empty">
      <div class="empty-icon">${icon('search', { size: 24 })}</div>
      <h3>No lessons match</h3>
      <p>Try a different word or choose another category.</p>
      <button class="btn btn-sm btn-outline mt-1" id="lib-clear">Clear filters</button>
    </div></div>`}

    <section class="card pad library-sources">
      <h3 style="font-size:14px">${icon('info', { size: 15 })} Sources & credits</h3>
      <p class="tiny faint" style="margin-top:5px;line-height:1.65">Lessons are written for this academy. Illustrative positions use chess.js and the included piece sets. Historical game scores follow the public record; uncertain details are marked in the text.</p>
      <div class="library-source-list">
        ${SOURCES.map((source) => `<div><strong>${escapeHtml(source.label)}</strong><span>${escapeHtml(source.text)}</span>${source.url ? `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${icon('external', { size: 11 })} Source</a>` : ''}</div>`).join('')}
      </div>
    </section>`;

  byId('lib-search')?.addEventListener('input', (event) => {
    query = event.target.value;
    const focus = document.activeElement === event.target;
    renderList();
    if (focus) {
      const input = byId('lib-search');
      input?.focus();
      if (input) input.setSelectionRange(input.value.length, input.value.length);
    }
  });
  byId('lib-continue')?.addEventListener('click', () => openLesson(nextLesson.id));
  byId('lib-clear')?.addEventListener('click', () => { query = ''; category = 'all'; renderList(); });
  byId('lib-categories')?.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-category]');
    if (!chip) return;
    category = chip.dataset.category;
    renderList();
  });
  rootEl.querySelectorAll('[data-lesson]').forEach((card) => {
    card.addEventListener('click', () => openLesson(card.dataset.lesson));
  });
  rootEl.querySelectorAll('[data-guided]').forEach((card) => {
    card.addEventListener('click', () => openGuidedLesson(appRef, card.dataset.guided));
  });
}

function filterLessons() {
  const needle = query.trim().toLowerCase();
  return LESSONS.filter((lesson) => {
    if (category !== 'all' && lesson.category !== category) return false;
    if (!needle) return true;
    const haystack = `${lesson.title} ${lesson.summary} ${(lesson.tags || []).join(' ')} ${lesson.body?.join(' ') || ''}`.toLowerCase();
    return haystack.includes(needle);
  });
}

function lessonCard(lesson, read) {
  const cat = categoryById(lesson.category);
  const isRead = read.has(lesson.id);
  return `<article class="library-card ${isRead ? 'is-read' : ''}" data-lesson="${escapeHtml(lesson.id)}" tabindex="0" role="button" aria-label="Open lesson: ${escapeHtml(lesson.title)}">
    <div class="library-card-top">
      <span class="library-card-icon">${icon(cat?.icon || 'book', { size: 17 })}</span>
      <span class="badge badge-outline">${escapeHtml(lesson.level)}</span>
      ${isRead ? `<span class="library-read">${icon('check-circle', { size: 14 })} Read</span>` : `<span class="tiny faint">${lesson.minutes} min</span>`}
    </div>
    <h3>${escapeHtml(lesson.title)}</h3>
    <p>${escapeHtml(lesson.summary)}</p>
    <div class="library-card-foot">
      <span>${escapeHtml(cat?.short || '')}</span>
      <span>${icon('clock', { size: 12 })} ${lesson.minutes} min</span>
    </div>
  </article>`;
}

/* ------------------------------------------------------------------ */
/* Lesson detail                                                       */
/* ------------------------------------------------------------------ */

function openLesson(id) {
  const lesson = getLesson(id);
  if (!lesson) return;
  currentLesson = lesson;
  currentGame = null;
  steps = [];
  stepIndex = 0;
  stopAutoplay();
  const cat = categoryById(lesson.category);
  const read = readSet();
  const isRead = read.has(lesson.id);

  let gameMeta = null;
  if (lesson.game?.pgn) {
    try {
      currentGame = new Chess();
      currentGame.loadPgn(lesson.game.pgn, { strict: false });
      const verbose = currentGame.history({ verbose: true });
      steps = [{ fen: new Chess().fen(), san: null, from: null, to: null, note: 'Starting position', check: null }];
      const replay = new Chess();
      for (const move of verbose) {
        replay.move({ from: move.from, to: move.to, promotion: move.promotion });
        const highlight = (lesson.game.highlights || []).find((h) => Number(h.ply) === replay.history().length);
        steps.push({ fen: replay.fen(), san: move.san, from: move.from, to: move.to, note: highlight?.text || '', check: replay.isCheck() ? findKing(replay) : null });
      }
      gameMeta = lesson.game;
    } catch (error) {
      console.warn('Could not parse library game', error);
      currentGame = null;
    }
  } else if (lesson.line?.moves?.length) {
    const startFen = lesson.line.startFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const start = new Chess(startFen);
    currentGame = start;
    steps = [{ fen: start.fen(), san: null, from: null, to: null, note: 'Starting position', check: start.isCheck() ? findKing(start) : null }];
    const replay = new Chess(startFen);
    for (const entry of lesson.line.moves) {
      let move = null;
      try { move = replay.move(entry.san); } catch { move = null; }
      if (!move) break;
      steps.push({ fen: replay.fen(), san: move.san, from: move.from, to: move.to, note: entry.note || '', check: replay.isCheck() ? findKing(replay) : null });
    }
    gameMeta = null;
  } else if (lesson.diagram?.fen) {
    steps = [{ fen: lesson.diagram.fen, san: null, from: null, to: null, note: lesson.diagram.caption || '', check: null }];
  } else {
    steps = [{ fen: new Chess().fen(), san: null, from: null, to: null, note: '', check: null }];
  }
  if (!steps.length) steps = [{ fen: new Chess().fen(), san: null, note: '', from: null, to: null }];
  stepIndex = steps.length > 1 ? 1 : 0;

  const content = lesson.body?.map((paragraph) => `<p>${paragraph}</p>`).join('') || '';
  const points = lesson.points?.length ? `<div class="lesson-points"><h4>${icon('check', { size: 14 })} Key ideas</h4><ul>${lesson.points.map((point) => `<li>${point}</li>`).join('')}</ul></div>` : '';
  const facts = lesson.facts?.length ? `<dl class="lesson-facts">${lesson.facts.map((fact) => `<div><dt>${escapeHtml(fact.label)}</dt><dd>${escapeHtml(fact.value)}</dd></div>`).join('')}</dl>` : '';
  const headerLine = gameMeta ? `<div class="lesson-game-head">
      <span class="badge badge-gold">${icon('trophy', { size: 12 })} Classic game</span>
      <span class="small muted">${escapeHtml(gameMeta.white || 'White')} — ${escapeHtml(gameMeta.black || 'Black')}</span>
      <span class="tiny faint">${escapeHtml([gameMeta.event, gameMeta.site, gameMeta.date].filter(Boolean).join(' · '))}</span>
      <span class="mono small">${escapeHtml(gameMeta.result || '')}</span>
    </div>` : '';

  rootEl.innerHTML = `
    <div class="library-detail">
      <button class="btn btn-sm btn-ghost library-back" id="lib-back">${icon('arrow-left', { size: 14 })} All lessons</button>
      <div class="library-detail-head">
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <span class="badge badge-accent">${icon(cat?.icon || 'book', { size: 12 })} ${escapeHtml(cat?.name || '')}</span>
          <span class="badge badge-outline">${escapeHtml(lesson.level)}</span>
          <span class="tiny faint">${lesson.minutes} min read</span>
        </div>
        <h1 class="display">${escapeHtml(lesson.title)}</h1>
        <p class="lead">${escapeHtml(lesson.summary)}</p>
      </div>

      <div class="library-detail-grid">
        <div class="library-board-col">
          <div class="card pad library-board-card">
            ${headerLine}
            <div id="lesson-board"></div>
            <div class="library-step-controls">
              <button class="btn btn-sm btn-icon" id="step-start" title="Start position" aria-label="Start position">${icon('chevrons-left', { size: 16 })}</button>
              <button class="btn btn-sm btn-icon" id="step-prev" title="Previous move" aria-label="Previous move">${icon('chevron-left', { size: 16 })}</button>
              <button class="btn btn-sm ${steps.length > 1 ? 'btn-primary' : ''}" id="step-play" title="Play through the line">${icon('play', { size: 14 })} <span>Play</span></button>
              <button class="btn btn-sm btn-icon" id="step-next" title="Next move" aria-label="Next move">${icon('chevron-right', { size: 16 })}</button>
              <button class="btn btn-sm btn-icon" id="step-end" title="Final position" aria-label="Final position">${icon('chevrons-right', { size: 16 })}</button>
              <span class="spacer"></span>
              <button class="btn btn-sm btn-icon" id="lesson-flip" title="Flip the board" aria-label="Flip the board">${icon('flip', { size: 16 })}</button>
            </div>
            <div class="library-note" id="lesson-note"></div>
            ${steps.length > 1 ? '<div class="library-step-label" id="lesson-step-label"></div>' : ''}
          </div>
          <p class="tiny faint" style="line-height:1.6">${lesson.game?.source ? escapeHtml(lesson.game.source) : 'Use the controls to follow the example on the board.'}</p>
        </div>

        <div class="library-prose">
          ${content}
          ${points}
          ${facts}
          ${steps.length > 1 ? `<div class="lesson-moves" id="lesson-moves">
            <h4>${icon('list', { size: 14 })} ${gameMeta ? 'Game moves' : 'Line'}</h4>
            <div class="lesson-moves-list">
              ${steps.slice(1).map((step, index) => `<button class="lesson-move ${index + 1 === stepIndex ? 'current' : ''}" data-step="${index + 1}">
                <span class="tiny faint">${Math.floor(index / 2) + 1}${index % 2 === 0 ? '.' : '…'}</span> ${escapeHtml(step.san)}
              </button>`).join('')}
            </div>
          </div>` : ''}
          <div class="lesson-complete">
            <div>
              <strong>${isRead ? 'You have read this lesson' : 'Finished this lesson?'}</strong>
              <p class="tiny faint" style="margin-top:2px">Marking it complete adds it to your library progress.</p>
            </div>
            <button class="btn ${isRead ? 'btn-outline' : 'btn-primary'} btn-sm" id="mark-read">${icon(isRead ? 'check-circle' : 'check', { size: 14 })} ${isRead ? 'Completed' : 'Mark as read'}</button>
          </div>
        </div>
      </div>
    </div>`;

  byId('lib-back').addEventListener('click', () => { stopAutoplay(); board?.destroy(); board = null; renderList(); });
  byId('lesson-flip').addEventListener('click', () => board?.flip());
  byId('mark-read').addEventListener('click', () => toggleRead(lesson.id));
  byId('step-start').addEventListener('click', () => { stopAutoplay(); showStep(0); });
  byId('step-end').addEventListener('click', () => { stopAutoplay(); showStep(steps.length - 1); });
  byId('step-prev').addEventListener('click', () => { stopAutoplay(); showStep(stepIndex - 1); });
  byId('step-next').addEventListener('click', () => { stopAutoplay(); showStep(stepIndex + 1); });
  byId('step-play').addEventListener('click', () => toggleAutoplay());
  rootEl.querySelectorAll('[data-step]').forEach((button) => {
    button.addEventListener('click', () => { stopAutoplay(); showStep(Number(button.dataset.step)); });
  });

  board = new ChessBoard(document.getElementById('lesson-board'), {
    theme: appRef.settings.boardTheme,
    pieceSet: appRef.settings.pieceSet,
    showCoords: appRef.settings.showCoords,
    animation: appRef.settings.animation,
    interactive: false,
    orientation: 'white'
  });
  showStep(stepIndex);
}

function showStep(index) {
  if (!board || !steps.length) return;
  stepIndex = Math.max(0, Math.min(steps.length - 1, index));
  const step = steps[stepIndex];
  board.setPosition(step.fen, {
    lastMove: step.from ? { from: step.from, to: step.to } : null,
    checkSquare: step.check || null,
    animate: true
  });
  const note = byId('lesson-note');
  if (note) {
    if (step.note) {
      note.innerHTML = `<strong>${stepIndex ? escapeHtml(step.san || '') : 'Start'}</strong><span>${step.note}</span>`;
      note.hidden = false;
    } else if (stepIndex === steps.length - 1 && currentLesson?.diagram?.caption) {
      note.innerHTML = `<span>${escapeHtml(currentLesson.diagram.caption)}</span>`;
      note.hidden = false;
    } else {
      note.hidden = true;
    }
  }
  const label = byId('lesson-step-label');
  if (label) label.textContent = `${stepIndex} / ${steps.length - 1}`;
  rootEl?.querySelectorAll('[data-step]').forEach((button) => {
    button.classList.toggle('current', Number(button.dataset.step) === stepIndex);
  });
  const playButton = byId('step-play');
  if (playButton) playButton.innerHTML = autoplay ? `${icon('pause', { size: 14 })} <span>Pause</span>` : `${icon('play', { size: 14 })} <span>Play</span>`;
  if (stepIndex === steps.length - 1) stopAutoplay();
}

function toggleAutoplay() {
  if (autoplay) { stopAutoplay(); return; }
  if (steps.length < 2) return;
  if (stepIndex >= steps.length - 1) stepIndex = 0;
  autoplay = setInterval(() => {
    if (stepIndex >= steps.length - 1) { stopAutoplay(); return; }
    showStep(stepIndex + 1);
  }, 1100);
  showStep(stepIndex);
}

function stopAutoplay() {
  if (autoplay) clearInterval(autoplay);
  autoplay = null;
  const playButton = byId('step-play');
  if (playButton) playButton.innerHTML = `${icon('play', { size: 14 })} <span>Play</span>`;
}

function toggleRead(id) {
  const read = readSet();
  const wasRead = read.has(id);
  if (wasRead) read.delete(id);
  else read.add(id);
  appRef.state.study.read = [...read];
  const ever = new Set(Array.isArray(appRef.state.study.readEver) ? appRef.state.study.readEver : []);
  if (!wasRead && !ever.has(id)) {
    ever.add(id);
    appRef.state.study.readEver = [...ever];
    appRef.touchActivity('lesson');
  }
  appRef.save();
  toast(read.has(id) ? 'Lesson marked as read.' : 'Lesson marked unread.', 'success', { timeout: 1800 });
  openLesson(id);
}

function findKing(chess) {
  const color = chess.turn();
  for (const row of chess.board()) {
    for (const piece of row) {
      if (piece && piece.type === 'k' && piece.color === color) return piece.square;
    }
  }
  return null;
}
