// Play: human vs Stockfish, or two players on one board, with the live coach.
import { Chess } from '../../vendor/chess.js';
import { ChessBoard } from '../board.js';
import { LEVELS, getLevel } from '../engine.js';
import { PlayCoach } from '../teacher.js';
import { recordGame } from '../stats.js';
import { icon } from '../icons.js';
import { playSound } from '../sound.js';
import { openModal, toast, confirmDialog, promptDialog } from '../ui.js';
import {
  downloadFile, copyText, pickTextFile, fmtDuration, movesLabel, escapeHtml, opposite, turnName, fmtDate
} from '../utils.js';
import { loadOpenings, findOpeningByMoves } from '../openings.js';
import { playCheckmateCinematic, cancelCinematic } from '../cinematic.js';
import { getMission, parseMissionHash, missionGoals, completeMission, isMissionUnlocked, regionCleared } from '../journey.js';
import { ensureCosmetics, boardThemeFor } from '../cosmetics.js';
import { recordForGame, getProgression } from '../progression.js';
import { evaluateAchievements } from '../achievements.js';

const TIME_CONTROLS = [
  { id: 'none', label: 'No clock', short: 'Untimed', base: 0, increment: 0 },
  { id: '5+3', label: '5 min + 3s', short: '5 + 3', base: 5 * 60000, increment: 3000 },
  { id: '10+0', label: '10 min', short: '10 + 0', base: 10 * 60000, increment: 0 },
  { id: '15+10', label: '15 min + 10s', short: '15 + 10', base: 15 * 60000, increment: 10000 }
];
const timeControlById = (id) => TIME_CONTROLS.find((item) => item.id === id) || TIME_CONTROLS[0];

let appRef = null;
let rootEl = null;
let board = null;
let coach = null;
let game = null;
let mode = 'ai';
let levelId = 'casual';
let playerColor = 'w';
let orientation = 'w';
let startedAt = 0;
let lastMoveAt = 0;
let moveTimes = [];
let reviews = new Map();
let currentOpening = null;
let gameOver = false;
let savedRecord = null;
let aiThinking = false;
let aiToken = 0;
let destroyed = false;
let elapsedTimer = null;
let activeTab = 'coach';
let unsubscribers = [];
let boardTheme = 'wood';
let pieceSet = 'cburnett';
let journey = null;
let journeyRun = { hints: 0, undos: 0, result: null };
let timeControlId = 'none';
let clock = { active: false, base: 0, increment: 0, remaining: { w: 0, b: 0 }, turnStartedAt: 0 };

const $ = (sel) => rootEl?.querySelector(sel);

export default {
  async render(root, app) {
    appRef = app;
    rootEl = root;
    destroyed = false;
    gameOver = false;
    savedRecord = null;
    aiThinking = false;
    reviews = new Map();
    currentOpening = null;
    const requestedMission = parseMissionHash(location.hash) || app.pendingJourney || null;
    journey = requestedMission ? getMission(requestedMission.regionId, requestedMission.missionId) : null;
    if (app.pendingJourney) app.pendingJourney = null;
    if (journey && !isMissionUnlocked(app, journey.region, journey.mission)) {
      toast('That encounter is still sealed. Clear the encounters before it first.', 'warn', { timeout: 4200 });
      location.hash = '#/journey';
      return;
    }
    journeyRun = { hints: 0, undos: 0, result: null };
    mode = 'ai';
    levelId = journey ? journey.mission.level : (app.state.playSetup?.level || 'casual');
    playerColor = journey ? 'w' : app.state.playSetup?.color === 'black' ? 'b' : app.state.playSetup?.color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : 'w';
    boardTheme = app.settings.boardTheme;
    pieceSet = app.settings.pieceSet;
    orientation = playerColor;
    timeControlId = journey ? 'none' : (app.state.playSetup?.timeControl || 'none');

    root.innerHTML = `
      <div class="play-layout">
        <section class="board-column">
          ${journey ? missionBannerMarkup(journey.region, journey.mission) : ''}
          <div class="board-frame">
            <div class="player-bar" id="top-bar"></div>
            <div class="board-stage"><div id="play-board"></div></div>
            <div class="player-bar" id="bottom-bar"></div>
            <div class="board-toolbar" role="toolbar" aria-label="Game actions">
              <button class="btn btn-sm" data-action="new" title="New game">${icon('plus', { size: 15 })}<span class="btn-label">New game</span></button>
              <button class="btn btn-sm" data-action="undo" title="Take back your last move">${icon('undo', { size: 15 })}<span class="btn-label">Undo</span></button>
              <button class="btn btn-sm" data-action="flip" title="Flip the board">${icon('flip', { size: 15 })}<span class="btn-label">Flip</span></button>
              <button class="btn btn-sm ${app.settings.board3d ? 'btn-gold' : ''}" data-action="render3d" title="Toggle the 3D board" aria-pressed="${Boolean(app.settings.board3d)}">${icon('box', { size: 15 })}<span class="btn-label">3D</span></button>
              <button class="btn btn-sm" data-action="hint" title="Ask the engine for a move">${icon('bulb', { size: 15 })}<span class="btn-label">Hint</span></button>
              <button class="btn btn-sm" data-action="resign" title="Resign the game">${icon('flag', { size: 15 })}<span class="btn-label">Resign</span></button>
              <span class="spacer"></span>
              <button class="icon-btn" data-action="fen" title="Copy FEN" aria-label="Copy FEN">${icon('copy', { size: 16 })}</button>
              <button class="icon-btn" data-action="pgn" title="Export PGN" aria-label="Export PGN">${icon('download', { size: 16 })}</button>
              ${journey ? '' : `<button class="icon-btn" data-action="import" title="Import PGN" aria-label="Import PGN">${icon('upload', { size: 16 })}</button>`}
            </div>
            <div class="eval-strip" id="eval-strip" hidden>
              <span class="eval-value" id="eval-value">0.00</span>
              <span class="eval-line"><span class="white-bar" id="eval-fill" style="width:50%"></span></span>
              <span id="eval-note">Stockfish</span>
            </div>
          </div>
        </section>

        <aside class="play-side">
          <div class="play-side-head">
            <div class="tabs" role="tablist" aria-label="Game panels">
              <button class="tab active" data-tab="coach" role="tab" aria-selected="true">${icon('graduation-cap', { size: 14 })}<span>Coach</span></button>
              <button class="tab" data-tab="moves" role="tab" aria-selected="false">${icon('list', { size: 14 })}<span>Moves</span></button>
              <button class="tab" data-tab="info" role="tab" aria-selected="false">${icon('info', { size: 14 })}<span>Game</span></button>
            </div>
          </div>
          <div class="play-side-body">
            <div class="tab-panel active" id="tab-coach" role="tabpanel"><div id="coach-root"></div></div>
            <div class="tab-panel" id="tab-moves" role="tabpanel">
              <div class="moves-panel">
                <div id="move-list"></div>
                <div id="move-times"></div>
              </div>
            </div>
            <div class="tab-panel" id="tab-info" role="tabpanel"><div id="game-info"></div></div>
          </div>
          <div class="play-side-foot">
            <button class="btn btn-sm btn-outline" data-action="analyse" id="analyse-btn" disabled>${icon('activity', { size: 14 })} Analyse game</button>
            <span class="spacer"></span>
            <span class="tiny faint" id="engine-foot">Engine starting…</span>
          </div>
        </aside>
      </div>`;

    const off3dFailed = app.events.on('board3d:failed', () => {
      app.settings.board3d = false;
      app.save();
      const button = rootEl?.querySelector('[data-action="render3d"]');
      if (button) {
        button.classList.remove('btn-gold');
        button.setAttribute('aria-pressed', 'false');
      }
      toast('3D could not start in this browser. The 2D board is fully playable.', 'warn', { timeout: 4600 });
    });
    unsubscribers.push(off3dFailed);

    board = new ChessBoard($('#play-board'), {
      theme: boardTheme,
      pieceSet,
      showCoords: app.settings.showCoords,
      animation: app.settings.animation,
      renderer3d: Boolean(app.settings.board3d),
      theme3d: boardThemeFor(app),
      quality3d: app.settings.visualQuality || 'medium',
      reducedEffects: Boolean(app.settings.reducedEffects),
      cosmetics: ensureCosmetics(app),
      orientation,
      interactive: true,
      movesFor: (square) => {
        if (gameOver || destroyed || !game) return [];
        if (mode === 'ai' && (aiThinking || game.turn() !== playerColor)) return [];
        return game.moves({ square, verbose: true });
      },
      onMove: handleMove
    });

    coach = new PlayCoach({
      app,
      root: $('#coach-root'),
      mode: app.settings.teacherMode,
      onEval: handleEval
    });

    bindUi();
    startGame({ mode: 'ai', levelId, color: playerColor === 'b' ? 'black' : 'white', silent: true, fen: journey?.mission.fen || null });

    const offArrow = app.events.on('coach:arrow', ({ from, to }) => {
      if (!board || destroyed) return;
      board.setArrows([{ from, to, color: 'gold' }]);
    });
    const offStatus = app.events.on('engine:status', (status) => {
      const foot = $('#engine-foot');
      if (foot) foot.textContent = status.state === 'ready' ? 'Stockfish' : status.state === 'fallback' ? 'Fallback engine' : status.state === 'error' ? 'Engine offline' : 'Starting…';
      if (status.state === 'error') toast('The engine could not start. You can still play two-player games and use board coaching.', 'warn', { timeout: 6000 });
    });
    unsubscribers.push(offArrow, offStatus);
    const foot = $('#engine-foot');
    if (foot) foot.textContent = app.engine?.status?.state === 'ready' ? 'Stockfish' : 'Starting…';

    elapsedTimer = setInterval(updateClock, 1000);

  },

  destroy() {
    destroyed = true;
    aiToken += 1;
    clearInterval(elapsedTimer);
    elapsedTimer = null;
    unsubscribers.forEach((off) => off?.());
    unsubscribers = [];
    try { appRef?.engine?.stopPlay(); } catch { /* ignore */ }
    coach?.destroy();
    coach = null;
    board?.destroy();
    board = null;
    cancelCinematic();
    game = null;
    journey = null;
    journeyRun = { hints: 0, undos: 0, result: null };
    if (appRef) appRef.pendingJourney = null;
    rootEl = null;
    appRef = null;
  }
};

/* ================================================================== */
/* Game lifecycle                                                      */
/* ================================================================== */

function startGame({ mode: nextMode = mode, levelId: nextLevel = levelId, color = playerColor === 'b' ? 'black' : 'white', fen = null, silent = false, timeControl = null } = {}) {
  mode = nextMode === 'local' ? 'local' : 'ai';
  levelId = journey ? journey.mission.level : getLevel(nextLevel).id;
  playerColor = journey ? 'w' : color === 'black' ? 'b' : color === 'white' ? 'w' : (Math.random() < 0.5 ? 'w' : 'b');
  orientation = playerColor;
  timeControlId = journey ? 'none' : timeControlById(timeControl || timeControlId).id;
  const selectedClock = timeControlById(timeControlId);
  clock = {
    active: !journey && selectedClock.base > 0,
    base: selectedClock.base,
    increment: selectedClock.increment,
    remaining: { w: selectedClock.base, b: selectedClock.base },
    turnStartedAt: Date.now()
  };
  journeyRun = { hints: 0, undos: 0, result: null };
  game = fen ? new Chess(fen) : new Chess();
  gameOver = false;
  savedRecord = null;
  aiThinking = false;
  aiToken += 1;
  moveTimes = [];
  reviews = new Map();
  currentOpening = null;
  startedAt = Date.now();
  lastMoveAt = startedAt;

  if (!journey) {
    appRef.state.playSetup = { mode, level: levelId, color: playerColor === 'w' ? 'white' : 'black', timeControl: timeControlId };
    appRef.save();
  }

  if (!board) return;
  board.setOrientation(orientation === 'b' ? 'black' : 'white');
  board.setInteractive(true);
  board.setArrows([]);
  repaintBoard(false);
  renderPlayers();
  renderMoves();
  renderInfo();
  renderEval({ hidden: true });
  const analyseBtn = $('#analyse-btn');
  if (analyseBtn) analyseBtn.disabled = true;
  coach?.reset(new Chess(game.fen()), playerColor);
  if (!silent) toast(mode === 'local' ? 'Two-player game started. White moves first.' : `New game against ${getLevel(levelId).name}. You play ${turnName(playerColor)}.`, 'info', { timeout: 2600 });
  updateOpening();
  updateClock();
  renderMissionBanner();
  if (mode === 'ai' && game.turn() !== playerColor) scheduleAi(450);
}

function repaintBoard(animate = true) {
  if (!board || !game) return;
  const history = game.history({ verbose: true });
  const last = history[history.length - 1] || null;
  board.setPosition(game.fen(), {
    lastMove: last ? { from: last.from, to: last.to } : null,
    checkSquare: findCheckSquare(game),
    animate
  });
}

function findCheckSquare(currentGame) {
  if (!currentGame.isCheck()) return null;
  const turn = currentGame.turn();
  for (const row of currentGame.board()) {
    for (const piece of row) {
      if (piece && piece.type === 'k' && piece.color === turn) return piece.square;
    }
  }
  return null;
}

function handleMove({ from, to, promotion }) {
  if (!game || gameOver || destroyed) return;
  if (mode === 'ai' && (aiThinking || game.turn() !== playerColor)) return;
  const mover = game.turn();
  if (!consumeClock(mover)) { finishOnTime(mover); return; }
  const fenBefore = game.fen();
  let move = null;
  try {
    move = game.move({ from, to, promotion });
  } catch {
    move = null;
  }
  if (!move) {
    playSound('error');
    repaintBoard(false);
    return;
  }
  addClockIncrement(mover);
  const now = Date.now();
  moveTimes.push(Math.max(0, now - lastMoveAt));
  lastMoveAt = now;
  repaintBoard(true);
  playMoveSound(move);
  renderMoves();
  renderPlayers();
  renderInfo();
  updateOpening();
  renderMissionBanner();

  if (gameOverNow()) return finishFromBoard();

  const fenAfter = game.fen();
  const plyAfterMove = game.history().length;
  const review = coach?.afterMove({
    game: cloneGame(), move: { ...move }, fenBefore, fenAfter, color: mover, isPlayer: true
  });
  Promise.resolve(review).then((result) => {
    if (destroyed || !result) return;
    reviews.set(plyAfterMove, result.classification || null);
    renderMoves();
  }).catch(() => {});

  if (mode === 'ai' && game.turn() !== playerColor) {
    const afterReview = async () => {
      try { await review; } catch { /* ignore */ }
      if (!destroyed && !gameOver) scheduleAi(220);
    };
    afterReview();
  }
}

function playMoveSound(move) {
  if (move.san?.includes('#')) playSound('check');
  else if (move.san?.includes('+')) playSound('check');
  if (move.promotion) playSound('promote');
  else if (move.flags?.includes('k') || move.flags?.includes('q')) playSound('castle');
  else if (move.captured) playSound('capture');
  else playSound('move');
}

function scheduleAi(delay = 260) {
  if (mode !== 'ai' || gameOver || !game || destroyed) return;
  if (game.turn() === playerColor) return;
  const token = ++aiToken;
  aiThinking = true;
  renderPlayers();
  const timer = setTimeout(() => makeAiMove(token), delay);
  unsubscribers.push(() => clearTimeout(timer));
}

async function makeAiMove(token) {
  if (destroyed || token !== aiToken || !game || gameOver) return;
  if (game.turn() === playerColor) { aiThinking = false; renderPlayers(); return; }
  const fen = game.fen();
  try {
    await appRef.ensureEngine();
    const result = await appRef.engine.pickMove(fen, levelId);
    if (destroyed || token !== aiToken || !game || gameOver || game.fen() !== fen) return;
    const uci = result?.bestMove;
    if (!uci) throw new Error('No move');
    const legal = game.moves({ verbose: true }).find((move) => `${move.from}${move.to}${move.promotion || ''}` === uci);
    if (!legal) throw new Error('Engine returned an illegal move');
    if (!consumeClock(game.turn())) { finishOnTime(game.turn()); return; }
    game.move({ from: legal.from, to: legal.to, promotion: legal.promotion });
    addClockIncrement(legal.color);
    const now = Date.now();
    moveTimes.push(Math.max(0, now - lastMoveAt));
    lastMoveAt = now;
    aiThinking = false;
    repaintBoard(true);
    playMoveSound(legal);
    renderMoves();
    renderPlayers();
    renderInfo();
    updateOpening();
    renderMissionBanner();
    if (gameOverNow()) { finishFromBoard(); return; }
    coach?.afterMove({ game: cloneGame(), move: { ...legal }, fenBefore: fen, fenAfter: game.fen(), color: legal.color, isPlayer: false }).catch(() => {});
  } catch (error) {
    console.warn('AI move failed:', error);
    if (destroyed || token !== aiToken) return;
    aiThinking = false;
    renderPlayers();
    toast('The engine could not make a move. Check the engine status and try again.', 'error', { timeout: 5000 });
  }
}

function cloneGame() {
  const copy = new Chess();
  for (const san of game.history()) {
    try { copy.move(san); } catch { /* keep the moves that parsed */ }
  }
  return copy;
}

function gameEnd() {
  if (!game) return null;
  if (game.isCheckmate()) return { reason: 'Checkmate', winner: opposite(game.turn()), draw: false };
  if (game.isStalemate()) return { reason: 'Stalemate', winner: null, draw: true };
  if (game.isInsufficientMaterial()) return { reason: 'Insufficient material', winner: null, draw: true };
  if (game.isThreefoldRepetition()) return { reason: 'Threefold repetition', winner: null, draw: true };
  if (game.isDraw()) return { reason: 'Draw by the fifty-move rule', winner: null, draw: true };
  return null;
}

function gameOverNow() {
  const end = gameEnd();
  if (!end) return false;
  gameOver = true;
  clock.active = false;
  aiThinking = false;
  aiToken += 1;
  board?.setInteractive(false);
  renderPlayers();
  const result = end.draw ? 'draw' : end.winner === playerColor ? 'win' : 'loss';
  const text = end.draw ? `Draw — ${end.reason}` : `${turnName(end.winner)} wins — ${end.reason}`;
  const youWin = result === 'win';
  if (mode === 'local') playSound(end.draw ? 'draw' : 'win');
  else playSound(end.draw ? 'draw' : youWin ? 'win' : 'lose');
  coach?.noteGameOver(text);
  saveGame(end, result);
  return true;
}

function finishFromBoard() {
  renderMoves();
  renderInfo();
  renderPlayers();
}

function saveGame(end, result) {
  if (savedRecord || !appRef) return;
  const resultTag = end.draw ? '1/2-1/2' : end.winner === 'w' ? '1-0' : end.winner === 'b' ? '0-1' : '*';
  const record = {
    id: `game_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString(),
    mode,
    levelId: mode === 'ai' ? levelId : null,
    levelName: mode === 'ai' ? getLevel(levelId).name : 'Two-player',
    levelElo: mode === 'ai' ? getLevel(levelId).elo : null,
    playerColor,
    result,
    reason: end.reason,
    winner: end.winner || null,
    pgn: exportPgn({ resultTag }),
    movesSan: game.history(),
    moveTimes: moveTimes.slice(),
    timeControl: timeControlId,
    durationMs: Date.now() - startedAt,
    accuracy: null,
    opening: currentOpening ? { name: currentOpening.name, eco: currentOpening.eco } : null,
    analysis: null
  };
  try {
    const saved = recordGame(appRef, record);
    savedRecord = saved.game || record;
    const analyseBtn = $('#analyse-btn');
    if (analyseBtn) analyseBtn.disabled = false;
    let allNew = saved.newAchievements || [];
    if (journey) {
      const report = completeMission(appRef, journey.region, journey.mission, {
        result,
        game,
        hints: journeyRun.hints,
        undos: journeyRun.undos
      });
      allNew = [...allNew, ...evaluateAchievements(appRef)];
      appRef.syncProgression?.();
      const reveal = () => { if (!destroyed) showJourneyResult(end, result, report, allNew); };
      if (end.reason === 'Checkmate') playCheckmateCinematic({ app: appRef, end, playerColor, mode }).then(reveal);
      else reveal();
    } else if (!destroyed) {
      const reveal = () => { if (!destroyed) showGameOver(end, result, allNew); };
      if (end.reason === 'Checkmate') playCheckmateCinematic({ app: appRef, end, playerColor, mode }).then(reveal);
      else reveal();
    }
    allNew.forEach((achievement) => {
      toast(`<strong>${escapeHtml(achievement.title)}</strong><br>${escapeHtml(achievement.description || '')}`, 'success', { timeout: 6200 });
    });
  } catch (error) {
    console.error('Could not save the game:', error);
    toast('The game ended, but the record could not be saved.', 'error');
  }
}

function showGameOver(end, result, achievements) {
  const youWin = result === 'win';
  const draw = result === 'draw';
  const title = draw ? 'A draw' : mode === 'local' ? `${turnName(end.winner)} wins` : youWin ? 'You win' : 'Game over';
  const subtitle = draw ? `Draw by ${end.reason.toLowerCase()}.` : `${turnName(end.winner)} wins by ${end.reason.toLowerCase()}.`;
  const body = `
    <div class="game-over-card">
      <div class="game-over-icon"><img src="assets/pieces/${pieceSet}/${youWin ? 'wK' : draw ? 'wN' : 'bK'}.svg" alt=""></div>
      <h3 style="font-size:22px">${escapeHtml(title)}</h3>
      <p class="lead" style="font-size:13px">${escapeHtml(subtitle)}</p>
      <div class="row" style="justify-content:center;margin-top:8px">
        <span class="chip">${icon('clock', { size: 13 })} <strong>${fmtDuration(Date.now() - startedAt)}</strong></span>
        <span class="chip">${icon('move', { size: 13 })} <strong>${movesLabel(game.history().length)}</strong></span>
        ${mode === 'ai' ? `<span class="chip">${icon('cpu', { size: 13 })} <strong>${escapeHtml(getLevel(levelId).name)}</strong> · ≈${getLevel(levelId).elo}</span>` : ''}
      </div>
      ${matchReportMarkup(end, result)}
      ${achievements.length ? `<div class="mt-2" style="width:100%"><p class="tiny faint mb-1">New milestones</p><div class="row" style="justify-content:center">${achievements.map((a) => `<span class="badge badge-gold">${icon('award', { size: 12 })} ${escapeHtml(a.title)}</span>`).join('')}</div></div>` : ''}
      <p class="tiny faint" style="margin-top:10px">Accuracy is calculated only when you run <b>Game analysis</b>. This app does not estimate accuracy from the result.</p>
    </div>`;
  const modal = openModal({
    title: 'Game finished',
    body,
    wide: false,
    actions: [
      { label: 'Close', variant: 'btn-ghost' },
      {
        label: 'Analyse game',
        variant: 'btn-primary',
        icon: 'activity',
        onClick: () => {
          appRef.pendingAnalysisGameId = savedRecord?.id || null;
          appRef.navigate('analysis');
        }
      },
      {
        label: 'Rematch',
        variant: 'btn-outline',
        icon: 'refresh',
        onClick: () => {
          modal.close();
          startGame({ mode, levelId, color: playerColor === 'w' ? 'white' : 'black', timeControl: timeControlId });
        }
      }
    ],
    onClose: () => {}
  });
}

function matchReportMarkup(end, result) {
  const entries = [...reviews.entries()].filter(([, value]) => Boolean(value));
  const count = (name) => entries.filter(([, value]) => value === name).length;
  const reviewed = entries.length;
  const best = count('best');
  const inaccuracies = count('inaccuracy');
  const mistakes = count('mistake');
  const blunders = count('blunder');
  const history = game ? game.history({ verbose: true }) : [];
  const yourMoves = history.filter((_, index) => (playerColor === 'w' ? index % 2 === 0 : index % 2 === 1));
  const captures = yourMoves.filter((move) => move.captured).length;
  const castled = yourMoves.some((move) => move.flags?.includes('k') || move.flags?.includes('q'));
  const firstBlunderPly = entries
    .filter(([, value]) => value === 'blunder')
    .map(([ply]) => ply)
    .sort((a, b) => a - b)[0] ?? null;
  const blunderMove = firstBlunderPly ? history[firstBlunderPly - 1] : null;
  const xp = savedRecord ? recordForGame(savedRecord) : recordForGame({ result, levelElo: mode === 'ai' ? getLevel(levelId).elo : 800 });
  const local = mode === 'local';
  const subject = local ? 'White' : 'You';
  const castleText = castled ? (local ? 'castled the king to safety' : 'castled your king to safety') : 'never castled';

  const observations = [];
  if (currentOpening?.name) observations.push(`${subject} opened with the ${currentOpening.name}.`);
  if (captures) observations.push(`${subject} made ${captures} capture${captures === 1 ? '' : 's'} and ${castleText}.`);
  else observations.push(`${subject} finished without a capture and ${castleText}.`);
  if (blunderMove) {
    const number = Math.ceil(firstBlunderPly / 2);
    const label = blunderMove.color === 'w' ? `${number}.` : `${number}...`;
    observations.push(`The first clear slip was ${label}${blunderMove.san} on move ${number}.`);
  }

  let advice = 'Run Game analysis to turn the whole game into a move-by-move report with accuracy and critical moments.';
  if (end.reason === 'Time forfeit') advice = 'The clock decided this one. In a timed game, play the safe move first and calculate only when you have seconds to spare.';
  else if (blunderMove && blunders >= 2) advice = `Two or more slips usually decide a game. Start with ${Math.ceil(firstBlunderPly / 2)}${blunderMove.color === 'w' ? '.' : '...'}${blunderMove.san}: ask what your opponent threatened on the move before.`;
  else if (blunders >= 2) advice = 'Before every move, check every enemy capture and check. Two blunders usually decide a game more than one clever idea.';
  else if (mistakes + inaccuracies >= 3) advice = 'You kept the game close. Pause on forcing moves and ask what your opponent threatens before you commit.';
  else if (best >= Math.max(3, Math.round(reviewed * 0.6))) advice = 'Most of your reviewed moves were best or good. Keep this level and add one precise opening plan before the next game.';
  else if (result === 'win') advice = 'You converted the game. The next gain is to win the same position with fewer risky moves.';
  else if (result === 'draw') advice = 'A draw is a result to understand, not to ignore. Find the move where the advantage slipped.';
  else if (result === 'loss') advice = 'The result is saved. One honest review is worth more than ten quick games.';
  else if (reviewed >= 4) advice = 'Your move choices were steady. The next gain is in the opening plan and the first quiet move after the opening.';

  const progression = getProgression(appRef);
  return `<div class="match-report">
    <div class="match-report-head"><span>${icon('graduation-cap', { size: 13 })} Coach’s match report${local ? ' · both sides' : ''}</span><span class="match-report-xp">+${xp} XP</span></div>
    <div class="match-report-grid">
      <div><strong>${best}</strong><span>best</span></div>
      <div><strong>${inaccuracies}</strong><span>inaccuracies</span></div>
      <div><strong>${mistakes}</strong><span>mistakes</span></div>
      <div><strong>${blunders}</strong><span>blunders</span></div>
    </div>
    <ul class="match-report-notes">${observations.map((note) => `<li>${escapeHtml(note)}</li>`).join('')}</ul>
    <p>${escapeHtml(advice)}</p>
    <small>Level ${progression.level} · ${escapeHtml(progression.title.name)} · ${reviewed ? `${reviewed} move${reviewed === 1 ? '' : 's'} reviewed live` : 'live review had no complete sample'}${timeControlId !== 'none' ? ` · ${escapeHtml(timeControlById(timeControlId).label)}` : ''}</small>
  </div>`;
}

/* ================================================================== */
/* UI                                                                  */
/* ================================================================== */

function bindUi() {
  rootEl.querySelector('.tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-tab]');
    if (tab) setTab(tab.dataset.tab);
  });

  rootEl.querySelector('.board-toolbar').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    if (action === 'new') openSetup();
    else if (action === 'undo') undoMove();
    else if (action === 'flip') flipBoard();
    else if (action === 'render3d') toggle3d();
    else if (action === 'hint') showHint();
    else if (action === 'resign') resign();
    else if (action === 'fen') copyFen();
    else if (action === 'pgn') exportPgnFile();
    else if (action === 'import') importPgn();
  });
  rootEl.querySelector('#mission-banner')?.addEventListener('click', async (event) => {
    if (!event.target.closest('[data-mission-action="leave"]')) return;
    const ok = await confirmDialog({
      title: 'Leave this encounter?',
      message: 'The game in progress is not finished, so it will not be saved. You can return to the map and try again.',
      confirmText: 'Leave encounter'
    });
    if (ok) location.hash = '#/journey';
  });
  rootEl.querySelector('.play-side-foot').addEventListener('click', (event) => {
    if (event.target.closest('[data-action="analyse"]')) {
      if (savedRecord?.id) {
        appRef.pendingAnalysisGameId = savedRecord.id;
        appRef.navigate('analysis');
      } else toast('Finish the game before you analyse it.', 'info');
    }
  });
  rootEl.addEventListener('keydown', (event) => {
    if (event.target.matches('input, textarea, select')) return;
    if (event.key.toLowerCase() === 'f') { event.preventDefault(); flipBoard(); }
    if (event.key.toLowerCase() === 'u') { event.preventDefault(); undoMove(); }
    if (event.key.toLowerCase() === 'h') { event.preventDefault(); showHint(); }
  });
}

function setTab(name) {
  activeTab = name;
  rootEl.querySelectorAll('[data-tab]').forEach((tab) => {
    const active = tab.dataset.tab === name;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  rootEl.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${name}`);
  });
}

function renderPlayers() {
  if (!rootEl || !game) return;
  const topColor = orientation === 'w' ? 'b' : 'w';
  const bottomColor = orientation;
  const turn = gameOver ? null : game.turn();
  const top = $('#top-bar');
  const bottom = $('#bottom-bar');
  if (top) {
    top.innerHTML = playerBarHtml(topColor);
    top.classList.toggle('active', topColor === turn);
  }
  if (bottom) {
    bottom.innerHTML = playerBarHtml(bottomColor);
    bottom.classList.toggle('active', bottomColor === turn);
  }
}

function playerBarHtml(color) {
  const level = getLevel(levelId);
  const isYou = mode === 'local' || color === playerColor;
  const name = mode === 'local' ? (color === 'w' ? 'White' : 'Black') : isYou ? 'You' : journey ? journey.mission.name : level.name;
  const sub = mode === 'local'
    ? color === 'w' ? 'Player 1' : 'Player 2'
    : isYou ? `Human · ${turnName(color)}` : `Computer · ≈${level.elo} target`;
  const active = game && game.turn() === color && !gameOver;
  const thinking = active && mode === 'ai' && color !== playerColor && aiThinking;
  const image = `assets/pieces/${pieceSet}/${color}K.svg`;
  const tags = [];
  if (gameOver) tags.push('<span class="badge badge-outline">Game over</span>');
  else if (thinking) tags.push(`<span class="thinking-indicator"><i></i><i></i><i></i> Thinking</span>`);
  else if (active) tags.push('<span class="badge badge-accent">To move</span>');
  return `
    <div class="avatar"><img src="${image}" alt="${turnName(color)} king"></div>
    <div class="player-info"><strong>${escapeHtml(name)}</strong><small>${escapeHtml(sub)}</small></div>
    <div class="player-side-info">
      ${capturedMarkup(color)}
      ${clockMarkup(color)}
      <div class="player-tag">${tags.join('')}</div>
    </div>`;
}

const CAPTURE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };

function capturedPieces(color) {
  if (!game) return [];
  return game.history({ verbose: true })
    .filter((move) => move.color === color && move.captured)
    .map((move) => ({ type: move.captured, color: opposite(color) }));
}

function capturedMarkup(color) {
  const pieces = capturedPieces(color);
  if (!pieces.length) return '';
  const own = pieces.reduce((sum, piece) => sum + (CAPTURE_VALUES[piece.type] || 0), 0);
  const theirs = capturedPieces(opposite(color)).reduce((sum, piece) => sum + (CAPTURE_VALUES[piece.type] || 0), 0);
  const edge = own - theirs;
  return `<span class="player-captures" aria-label="Pieces captured">${pieces.map((piece) => `<img src="assets/pieces/${pieceSet}/${piece.color}${piece.type.toUpperCase()}.svg" alt="">`).join('')}</span>${edge > 0 ? `<span class="player-material">+${edge}</span>` : ''}`;
}

function clockMarkup(color) {
  if (!clock.base) return '';
  const remaining = displayClock(color);
  return `<span class="player-clock ${remaining < 30000 ? 'low' : ''} ${remaining <= 0 ? 'flagged' : ''}" data-clock-color="${color}" aria-label="${turnName(color)} clock">${formatClock(remaining)}</span>`;
}

function displayClock(color) {
  if (!clock.base) return 0;
  if (gameOver || !clock.active || !game || game.turn() !== color) return Math.max(0, clock.remaining[color]);
  return Math.max(0, clock.remaining[color] - (Date.now() - clock.turnStartedAt));
}

function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function consumeClock(color) {
  if (!clock.active || gameOver) return true;
  const now = Date.now();
  const remaining = Math.max(0, clock.remaining[color] - Math.max(0, now - clock.turnStartedAt));
  clock.remaining[color] = remaining;
  clock.turnStartedAt = now;
  if (remaining <= 0) return false;
  return true;
}

function addClockIncrement(color) {
  if (!clock.active || gameOver) return;
  clock.remaining[color] += clock.increment;
  clock.turnStartedAt = Date.now();
}

function finishOnTime(loser) {
  if (gameOver) return;
  clock.active = false;
  gameOver = true;
  aiThinking = false;
  aiToken += 1;
  board?.setInteractive(false);
  const end = { reason: 'Time forfeit', winner: opposite(loser), draw: false };
  const result = loser === playerColor ? 'loss' : 'win';
  const text = `${turnName(opposite(loser))} wins on time.`;
  playSound(result === 'win' ? 'win' : 'lose');
  coach?.noteGameOver(text);
  saveGame(end, result);
  renderPlayers();
  renderInfo();
}

function renderMoves() {
  const container = $('#move-list');
  if (!container || !game) return;
  const history = game.history({ verbose: true });
  if (!history.length) {
    container.innerHTML = `<div class="empty" style="padding:26px 14px">
      <div class="empty-icon" style="width:42px;height:42px">${icon('move', { size: 20 })}</div>
      <p>No moves yet. Play a move on the board to start.</p>
    </div>`;
    const times = $('#move-times');
    if (times) times.innerHTML = '';
    return;
  }
  let rows = '';
  for (let i = 0; i < history.length; i += 2) {
    const white = history[i];
    const black = history[i + 1];
    const ply = i + 1;
    rows += `<tr>
      <td class="ply-no">${Math.floor(i / 2) + 1}.</td>
      <td class="san-cell">${moveButton(white, ply)}</td>
      <td class="san-cell">${black ? moveButton(black, ply + 1) : ''}</td>
    </tr>`;
  }
  container.innerHTML = `<table class="move-table"><tbody>${rows}</tbody></table>`;
  container.querySelectorAll('[data-move-ply]').forEach((button) => {
    button.addEventListener('click', () => previewPosition(Number(button.dataset.movePly)));
  });
  const times = $('#move-times');
  if (times) {
    const avg = moveTimes.length ? Math.round(moveTimes.reduce((a, b) => a + b, 0) / moveTimes.length) : 0;
    times.innerHTML = `<div class="row" style="padding:10px 14px;border-top:1px solid var(--line-soft);gap:14px">
      <span class="tiny faint">${icon('clock', { size: 12 })} ${avg ? `${(avg / 1000).toFixed(1)}s per move` : 'No timing data'}</span>
      <span class="tiny faint">${icon('move', { size: 12 })} ${history.length} plies</span>
    </div>`;
  }
}

function moveButton(move, ply) {
  const classification = reviews.get(ply);
  const cls = classification ? `mv-${classification}` : '';
  const labels = { blunder: '??', mistake: '?', inaccuracy: '?!', best: '!' };
  const label = labels[classification] || '';
  return `<button class="move-btn ${cls}" data-move-ply="${ply}" title="View this position">${escapeHtml(move.san)}${label ? `<span class="mv-tag ${cls}" aria-label="${classification}">${label}</span>` : ''}</button>`;
}

function previewPosition(ply) {
  if (!game) return;
  const replay = new Chess();
  const history = game.history();
  for (let i = 0; i < ply; i += 1) {
    try { replay.move(history[i]); } catch { /* stop */ }
  }
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `<div id="preview-board" style="max-width:420px;margin:0 auto"></div>
    <div class="row" style="justify-content:center;margin-top:12px;gap:10px">
      <span class="badge badge-accent">Move ${Math.ceil(ply / 2)}${ply % 2 ? '' : '…'}</span>
      <span class="mono small">${escapeHtml(replay.history().slice(-4).join(' ') || 'Start position')}</span>
    </div>`;
  let previewBoard = null;
  openModal({
    title: 'Position preview',
    subtitle: 'Read-only. Close to return to the game.',
    body: wrapper,
    actions: [{ label: 'Back to game', variant: 'btn-primary' }],
    onMount: () => {
      previewBoard = new ChessBoard(wrapper.querySelector('#preview-board'), {
        theme: appRef.settings.boardTheme,
        pieceSet: appRef.settings.pieceSet,
        showCoords: appRef.settings.showCoords,
        interactive: false,
        orientation
      });
      const last = replay.history({ verbose: true }).slice(-1)[0];
      previewBoard.setPosition(replay.fen(), { lastMove: last ? { from: last.from, to: last.to } : null, checkSquare: findCheckSquare(replay), animate: false });
    },
    onClose: () => { previewBoard?.destroy(); previewBoard = null; }
  });
}

function renderInfo() {
  const container = $('#game-info');
  if (!container || !game) return;
  const level = getLevel(levelId);
  const history = game.history();
  container.innerHTML = `
    <div class="game-meta">
      <div class="meta-row"><span>Mode</span><strong>${mode === 'local' ? 'Two-player (local)' : 'Versus computer'}</strong></div>
      <div class="meta-row"><span>Opponent</span><strong>${mode === 'local' ? 'Human' : `${escapeHtml(level.name)} · ≈${level.elo} target`}</strong></div>
      <div class="meta-row"><span>You play</span><strong>${turnName(playerColor)}</strong></div>
      <div class="meta-row"><span>Opening</span><strong>${currentOpening ? `${escapeHtml(currentOpening.eco)} · ${escapeHtml(currentOpening.name)}` : 'Not recognised yet'}</strong></div>
      <div class="meta-row"><span>Moves</span><strong>${Math.ceil(history.length / 2)} · ${history.length} plies</strong></div>
      <div class="meta-row"><span>Time control</span><strong>${clock.base ? `${TIME_CONTROLS.find((item) => item.id === timeControlId)?.label || 'Timed'}${clock.increment ? ' · increment' : ''}` : 'No clock'}</strong></div>
      <div class="meta-row"><span>Game time</span><strong id="info-clock">${fmtDuration(Date.now() - startedAt)}</strong></div>
      <hr class="divider">
      <p class="tiny faint" style="line-height:1.6">Opening names come from the Lichess opening database (CC0). Engine strength targets are estimates, not official ratings.</p>
      <div class="two-col">
        <button class="btn btn-sm btn-outline" data-info="copy-fen">${icon('copy', { size: 14 })} Copy FEN</button>
        <button class="btn btn-sm btn-outline" data-info="copy-pgn">${icon('copy', { size: 14 })} Copy PGN</button>
      </div>
      ${journey ? '<p class="tiny faint">A Journey encounter starts from its own position. Loading a FEN or importing a game is disabled.</p>' : `<div class="two-col">
        <button class="btn btn-sm btn-outline" data-info="load-fen">${icon('zoom-in', { size: 14 })} Load FEN</button>
        <button class="btn btn-sm btn-outline" data-info="import">${icon('upload', { size: 14 })} Import PGN</button>
      </div>`}
      <p class="tiny faint" style="margin-top:2px">Teaching mode: <b>${escapeHtml(appRef.settings.teacherMode)}</b>. Change it in the Coach panel.</p>
    </div>`;
  container.querySelectorAll('[data-info]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.info;
      if (action === 'copy-fen') copyFen();
      else if (action === 'copy-pgn') copyPgn();
      else if (action === 'load-fen') loadFen();
      else if (action === 'import') importPgn();
    });
  });
}

function updateClock() {
  if (!game) return;
  const elapsed = fmtDuration(Date.now() - startedAt);
  const node = $('#info-clock');
  if (node) node.textContent = elapsed;
  if (clock.active && !gameOver) {
    const turn = game.turn();
    const remaining = displayClock(turn);
    if (remaining <= 0) {
      finishOnTime(turn);
      return;
    }
    const clockNode = rootEl?.querySelector(`[data-clock-color="${turn}"]`);
    if (clockNode) {
      clockNode.textContent = formatClock(remaining);
      clockNode.classList.toggle('low', remaining < 30000);
      clockNode.classList.toggle('flagged', remaining <= 0);
    }
  }
}

function renderEval(payload) {
  const strip = $('#eval-strip');
  if (!strip) return;
  if (payload?.hidden) { strip.hidden = true; return; }
  strip.hidden = false;
  const { scoreWhite = 0, mateWhite = null, depth = null, source = 'stockfish' } = payload;
  let percent = 50;
  let text = '0.00';
  if (mateWhite !== null && mateWhite !== undefined) {
    percent = mateWhite > 0 ? 100 : 0;
    text = `M${Math.abs(mateWhite)}`;
  } else {
    const cpp = Math.max(-1000, Math.min(1000, scoreWhite));
    percent = 50 + (cpp / 1000) * 50;
    text = `${scoreWhite >= 0 ? '+' : ''}${(scoreWhite / 100).toFixed(2)}`;
  }
  $('#eval-value').textContent = text;
  $('#eval-fill').style.width = `${percent}%`;
  $('#eval-note').textContent = `${source === 'fallback' ? 'Fallback' : 'Stockfish'}${depth ? ` · d${depth}` : ''}`;
}

function handleEval(payload) {
  if (!payload || destroyed) return;
  renderEval(payload);
}

/* ================================================================== */
/* Actions                                                             */
/* ================================================================== */

function openSetup() {
  if (journey) {
    startGame({ mode: 'ai', levelId: journey.mission.level, color: 'white' });
    return;
  }
  const current = { mode, level: levelId, color: playerColor === 'b' ? 'black' : 'white', timeControl: timeControlId };
  const body = `
    <div class="stack">
      <div class="field">
        <span class="label">Opponent</span>
        <div class="segmented" role="group" aria-label="Opponent type" id="setup-mode">
          <button type="button" data-mode="ai" class="${current.mode === 'ai' ? 'active' : ''}">${icon('cpu', { size: 14 })} Computer</button>
          <button type="button" data-mode="local" class="${current.mode === 'local' ? 'active' : ''}">${icon('users', { size: 14 })} Two players</button>
        </div>
      </div>
      <div class="field">
        <span class="label">Your colour</span>
        <div class="color-choice">
          <label><input type="radio" name="setup-color" value="white" ${current.color === 'white' ? 'checked' : ''}><span class="cc"><img src="assets/pieces/${pieceSet}/wK.svg" alt="">White</span></label>
          <label><input type="radio" name="setup-color" value="black" ${current.color === 'black' ? 'checked' : ''}><span class="cc"><img src="assets/pieces/${pieceSet}/bK.svg" alt="">Black</span></label>
          <label><input type="radio" name="setup-color" value="random"><span class="cc">${icon('shuffle', { size: 22 })}<span>Random</span></span></label>
        </div>
      </div>
      <div class="field">
        <span class="label">Clock</span>
        <div class="segmented" role="group" aria-label="Time control" id="setup-clock">
          ${TIME_CONTROLS.map((control) => `<button type="button" data-time="${control.id}" class="${current.timeControl === control.id ? 'active' : ''}">${icon(control.id === 'none' ? 'ban' : 'clock', { size: 13 })} ${control.label}</button>`).join('')}
        </div>
        <p class="tiny faint" style="margin-top:5px">A clock records a real time forfeit. Takebacks are disabled while it runs. Journey encounters stay untimed.</p>
      </div>
      <div id="setup-level-wrap" class="field ${current.mode === 'local' ? 'hidden' : ''}">
        <span class="label">Computer strength <span class="faint" style="text-transform:none;letter-spacing:0">(estimated target)</span></span>
        <div class="level-list" role="radiogroup">
          ${LEVELS.map((level) => `<label class="level-option"><input type="radio" name="setup-level" value="${level.id}" ${level.id === current.level ? 'checked' : ''}><span class="lv"><strong>${level.name}</strong><small>${level.elo === 2400 ? '2400+' : `≈ ${level.elo}`}</small></span></label>`).join('')}
        </div>
      </div>
      <p class="tiny faint">The engine uses Stockfish skill, search-depth and calibrated strength limits. Lower levels choose from several good moves instead of playing nonsense. A target number is not an official rating.</p>
    </div>`;
  const modal = openModal({
    title: 'New game',
    subtitle: 'Choose an opponent, a colour and a strength.',
    body,
    actions: [
      { label: 'Cancel', variant: 'btn-ghost' },
      {
        label: 'Start game',
        variant: 'btn-primary',
        icon: 'play',
        onClick: ({ modal: modalEl }) => {
          const nextMode = modalEl.querySelector('#setup-mode .active')?.dataset.mode || 'ai';
          const color = modalEl.querySelector('input[name="setup-color"]:checked')?.value || 'white';
          const nextLevel = modalEl.querySelector('input[name="setup-level"]:checked')?.value || levelId;
          const nextTime = modalEl.querySelector('#setup-clock .active')?.dataset.time || 'none';
          modal.close();
          startGame({ mode: nextMode, levelId: nextLevel, color, timeControl: nextTime });
        }
      }
    ],
    onMount: (modalEl) => {
      modalEl.querySelectorAll('#setup-mode button').forEach((button) => {
        button.addEventListener('click', () => {
          modalEl.querySelectorAll('#setup-mode button').forEach((b) => b.classList.toggle('active', b === button));
          const wrap = modalEl.querySelector('#setup-level-wrap');
          if (wrap) wrap.classList.toggle('hidden', button.dataset.mode === 'local');
        });
      });
      modalEl.querySelectorAll('#setup-clock button').forEach((button) => {
        button.addEventListener('click', () => {
          modalEl.querySelectorAll('#setup-clock button').forEach((b) => b.classList.toggle('active', b === button));
        });
      });
    }
  });
  void modal;
}

function flipBoard() {
  if (!board) return;
  board.flip();
  orientation = orientation === 'w' ? 'b' : 'w';
  playSound('click');
  renderPlayers();
}

function undoMove() {
  if (!game || !game.history().length) { toast('There is no move to take back.', 'info'); return; }
  if (gameOver) { toast('This game has finished. Start a new game instead.', 'info'); return; }
  if (journey?.mission.noHints) { toast('This encounter forbids takebacks. The move has to stand.', 'warn', { timeout: 3200 }); return; }
  if (clock.base > 0) { toast('Takebacks are disabled while a clock is running. Start an untimed game to review freely.', 'warn', { timeout: 3600 }); return; }
  aiToken += 1;
  aiThinking = false;
  try { appRef.engine?.stopPlay(); } catch { /* ignore */ }
  game.undo();
  if (moveTimes.length) moveTimes.pop();
  if (mode === 'ai' && game.turn() !== playerColor && game.history().length) {
    game.undo();
    if (moveTimes.length) moveTimes.pop();
  }
  gameOver = false;
  savedRecord = null;
  board?.setInteractive(true);
  if (journey) journeyRun.undos += 1;
  reviews.clear();
  repaintBoard(false);
  renderMoves();
  renderPlayers();
  renderInfo();
  updateOpening();
  coach?.reset(new Chess(game.fen()), playerColor);
  renderMissionBanner();
  playSound('click');
  if (mode === 'ai' && game.turn() !== playerColor) scheduleAi(350);
}

async function showHint() {
  if (!game || gameOver) { toast('There is no move to hint in a finished game.', 'info'); return; }
  if (mode === 'ai' && (aiThinking || game.turn() !== playerColor)) { toast('Wait until it is your turn.', 'info'); return; }
  if (journey?.mission.noHints) { toast('This encounter forbids hints. The move has to be yours.', 'warn', { timeout: 3200 }); return; }
  const fen = game.fen();
  try {
    await appRef.ensureAnalysisEngine();
    const result = await appRef.engine.analyse(fen, { depth: 12, movetime: 900, multiPV: 1 });
    if (!result?.bestMove || !game || game.fen() !== fen) return;
    const from = result.bestMove.slice(0, 2);
    const to = result.bestMove.slice(2, 4);
    const promotion = result.bestMove.slice(4, 5) || undefined;
    const clone = new Chess(fen);
    let move = null;
    try { move = clone.move({ from, to, promotion }); } catch { move = null; }
    if (!move) return;
    board?.setArrows([{ from, to, color: 'gold' }]);
    coach?.showHint({ from, to, san: move.san });
    if (journey) journeyRun.hints += 1;
    renderMissionBanner();
    playSound('hint');
    const verb = result.lines?.[0]?.mate != null ? 'forces mate' : 'is the engine’s best move';
    toast(`Hint: <b>${escapeHtml(move.san)}</b> ${verb}.`, 'info', { timeout: 3500 });
  } catch (error) {
    console.warn(error);
    toast('The engine cannot give a hint right now. Check the engine status.', 'error');
  }
}

async function resign() {
  if (!game || gameOver) { toast('No game is in progress.', 'info'); return; }
  const ok = await confirmDialog({
    title: 'Resign this game?',
    message: 'The game will be recorded as a loss. You cannot undo a resignation.',
    confirmText: 'Resign',
    danger: true
  });
  if (!ok || !game) return;
  gameOver = true;
  clock.active = false;
  aiThinking = false;
  aiToken += 1;
  board?.setInteractive(false);
  playSound('lose');
  coach?.noteGameOver('You resigned');
  const end = { reason: 'Resignation', winner: opposite(playerColor), draw: false };
  saveGame(end, 'loss');
  renderPlayers();
}

async function copyFen() {
  if (!game) return;
  const ok = await copyText(game.fen());
  toast(ok ? 'FEN copied to the clipboard.' : 'Could not copy the FEN.', ok ? 'success' : 'error');
}

async function copyPgn() {
  if (!game) return;
  const ok = await copyText(exportPgn());
  toast(ok ? 'PGN copied to the clipboard.' : 'Could not copy the PGN.', ok ? 'success' : 'error');
}

function exportPgn({ resultTag = null } = {}) {
  if (!game) return '';
  const white = mode === 'local' ? 'White (local)' : playerColor === 'w' ? 'Student' : `${getLevel(levelId).name} (engine)`;
  const black = mode === 'local' ? 'Black (local)' : playerColor === 'b' ? 'Student' : `${getLevel(levelId).name} (engine)`;
  const end = gameEnd();
  const tag = resultTag || (end ? (end.draw ? '1/2-1/2' : end.winner === 'w' ? '1-0' : '0-1') : '*');
  const date = new Date();
  const headers = [
    '[Event "GAMBIT Chess Academy"]',
    '[Site "Local browser"]',
    `[Date "${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}"]`,
    `[White "${white}"]`,
    `[Black "${black}"]`,
    `[Result "${tag}"]`,
    mode === 'ai' && playerColor === 'b' ? `[WhiteElo "${getLevel(levelId).elo}"]` : null,
    mode === 'ai' && playerColor === 'w' ? `[BlackElo "${getLevel(levelId).elo}"]` : null,
    currentOpening ? `[Opening "${currentOpening.name.replace(/"/g, "'")}"]` : null,
    '[Annotator "GAMBIT Chess Academy"]'
  ].filter(Boolean).join('\n');
  const raw = game.pgn({ maxWidth: 80, newline: '\n' }).trim();
  const moves = raw.split('\n').filter((line) => !line.trim().startsWith('[')).join(' ').replace(/\s*(1-0|0-1|1\/2-1\/2|\*)\s*$/, '').trim();
  return `${headers}\n\n${moves || ''} ${tag}\n`;
}

function exportPgnFile() {
  if (!game) return;
  downloadFile(`chess-academy-${new Date().toISOString().slice(0, 10)}.pgn`, exportPgn(), 'application/x-chess-pgn');
  toast('PGN file exported.');
}

async function importPgn() {
  if (journey) { toast('PGN import is disabled during a Journey encounter.', 'warn'); return; }
  const choice = await openModal({
    title: 'Import a PGN',
    subtitle: 'Paste a game or choose a .pgn file. Imported games open for review and can be continued on the board.',
    body: `<div class="stack"><div class="field"><label class="label" for="pgn-text">PGN</label><textarea class="textarea" id="pgn-text" rows="8" placeholder="[Event ...]\n\n1. e4 e5 2. Nf3 ..."></textarea></div>
    <button class="btn btn-sm btn-outline" type="button" id="pgn-file">${icon('upload', { size: 14 })} Choose a .pgn file</button></div>`,
    actions: [
      { label: 'Cancel', variant: 'btn-ghost' },
      {
        label: 'Load PGN',
        variant: 'btn-primary',
        onClick: async ({ modal }) => {
          const text = modal.querySelector('#pgn-text')?.value?.trim();
          if (!text) { toast('Paste a PGN first.', 'warn'); return false; }
          loadPgnText(text);
        }
      }
    ],
    onMount: (modal) => {
      modal.querySelector('#pgn-file').addEventListener('click', async () => {
        try {
          const file = await pickTextFile();
          modal.querySelector('#pgn-text').value = file.text;
        } catch { /* cancelled */ }
      });
    }
  });
  return choice;
}

function loadPgnText(text) {
  if (journey) { toast('PGN import is disabled during a Journey encounter.', 'warn'); return false; }
  const next = new Chess();
  try {
    next.loadPgn(text, { strict: false });
  } catch (error) {
    toast('That PGN is not valid: ' + (error.message || 'parse error'), 'error', { timeout: 6000 });
    return false;
  }
  if (!next.history().length) { toast('That PGN contains no moves.', 'warn'); return false; }
  game = next;
  mode = 'local';
  timeControlId = 'none';
  clock = { active: false, base: 0, increment: 0, remaining: { w: 0, b: 0 }, turnStartedAt: 0 };
  gameOver = false;
  savedRecord = null;
  aiThinking = false;
  aiToken += 1;
  moveTimes = [];
  reviews.clear();
  startedAt = Date.now();
  lastMoveAt = startedAt;
  playerColor = game.turn() === 'b' ? 'b' : 'w';
  orientation = playerColor;
  board?.setOrientation(orientation === 'b' ? 'black' : 'white');
  board?.setInteractive(true);
  repaintBoard(false);
  renderPlayers();
  renderMoves();
  renderInfo();
  updateOpening();
  coach?.reset(new Chess(game.fen()), playerColor);
  toast('PGN loaded. You can review or continue from the final position.', 'success');
  return true;
}

async function loadFen() {
  if (journey) { toast('Position loading is disabled during a Journey encounter.', 'warn'); return; }
  const value = await promptDialog({
    title: 'Load a FEN position',
    label: 'FEN',
    value: game?.fen() || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    placeholder: 'Paste a FEN',
    multiline: false,
    confirmText: 'Load position'
  });
  if (!value) return;
  let next;
  try { next = new Chess(value.trim()); } catch { next = null; }
  if (!next) { toast('That FEN is not valid.', 'error'); return; }
  game = next;
  timeControlId = 'none';
  clock = { active: false, base: 0, increment: 0, remaining: { w: 0, b: 0 }, turnStartedAt: 0 };
  gameOver = false;
  savedRecord = null;
  moveTimes = [];
  reviews.clear();
  startedAt = Date.now();
  lastMoveAt = startedAt;
  aiToken += 1;
  aiThinking = false;
  playerColor = game.turn() === 'b' ? 'b' : 'w';
  orientation = playerColor;
  board?.setOrientation(orientation === 'b' ? 'black' : 'white');
  board?.setInteractive(true);
  repaintBoard(false);
  renderPlayers();
  renderMoves();
  renderInfo();
  renderEval({ hidden: true });
  coach?.reset(new Chess(game.fen()), playerColor);
  updateOpening();
  toast('Position loaded. Play continues from this FEN.', 'success');
  if (mode === 'ai' && game.turn() !== playerColor) scheduleAi(400);
}

async function updateOpening() {
  if (!game) return;
  try {
    await loadOpenings();
    const match = findOpeningByMoves(game.history());
    currentOpening = match?.opening || null;
    if (!destroyed) renderInfo();
  } catch {
    currentOpening = null;
  }
}

/* ================================================================== */
/* Journey missions and 3D toggle                                      */
/* ================================================================== */

function missionBannerMarkup(region, mission) {
  return `<div class="mission-banner" id="mission-banner">
    <div class="mission-banner-signal" aria-hidden="true">${icon(mission.kind === 'boss' ? 'crown' : 'map', { size: 18 })}</div>
    <div class="mission-banner-copy">
      <span class="eyebrow">${escapeHtml(region.name)}</span>
      <strong>${escapeHtml(mission.name)}</strong>
      <small>${mission.kind === 'boss' ? `Boss encounter · Dossier: ${escapeHtml(mission.style || 'Unknown')}` : 'Journey encounter'}</small>
    </div>
    <div class="mission-live" id="mission-live" aria-live="polite"></div>
    <button class="icon-btn" type="button" data-mission-action="leave" title="Leave this encounter" aria-label="Leave this encounter">${icon('x', { size: 16 })}</button>
  </div>`;
}

function renderMissionBanner() {
  const host = $('#mission-live');
  if (!host || !journey || !game) return;
  const goals = missionGoals(journey.mission, game, journeyRun);
  host.innerHTML = goals.map((goal) => {
    const state = goal.met === true ? 'met' : goal.met === false ? 'failed' : 'pending';
    const mark = state === 'met' ? icon('check', { size: 11 }) : state === 'failed' ? icon('x', { size: 11 }) : icon('dot', { size: 11 });
    return `<span class="mission-live-item ${state}" title="${escapeHtml(goal.detail || goal.label)}">${mark}<span>${escapeHtml(goal.label)}</span>${goal.note ? `<b>${escapeHtml(goal.note)}</b>` : ''}</span>`;
  }).join('');
}

function showJourneyResult(end, result, report, achievements) {
  const complete = report.completed;
  const won = result === 'win';
  const chapterDone = Boolean(journey && regionCleared(appRef, journey.region) === journey.region.missions.length);
  const title = complete ? (chapterDone ? 'Chapter cleared' : 'Encounter cleared') : won ? 'Win recorded — oath not met' : 'The encounter holds';
  const stars = complete ? Math.max(report.best || 0, report.stars || 0) : report.stars || 0;
  const body = `
    <div class="mission-result ${complete ? 'won' : won ? 'partial' : 'lost'}">
      <div class="mission-result-stars" aria-label="${stars} of 3 stars">${[0, 1, 2].map((i) => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('')}</div>
      <h3>${escapeHtml(title)}</h3>
      <p class="lead" style="font-size:13px">${complete ? (report.firstClear ? (chapterDone ? 'Every encounter in this chapter is cleared. Your stars and progress are saved.' : 'The encounter is cleared. Your stars and progress are saved.') : 'This encounter was already cleared. Your best star rank is kept.') : won ? 'You won the game, but you did not meet every condition. The encounter stays open.' : 'The opponent held the line. Nothing is lost: study the game and try again.'}</p>
      ${complete && report.best > report.stars ? `<p class="tiny gold">Best kept: ${report.best} stars · this run: ${report.stars || 0}</p>` : ''}
      <ul class="mission-goal-list">
        ${report.goals.map((goal) => `<li class="${goal.met === true ? 'met' : 'missed'}">${goal.met === true ? icon('check-circle', { size: 15 }) : icon('x', { size: 15 })}<span>${escapeHtml(goal.label)}${goal.note ? ` <b>${escapeHtml(goal.note)}</b>` : ''}</span></li>`).join('')}
      </ul>
      ${complete && journey?.mission.kind === 'boss' && report.firstClear ? `<p class="mission-reward">${icon('award', { size: 14 })} Boss sigil recorded. New regalia may be waiting in the Armoury.</p>` : ''}
      ${achievements.length ? `<div class="row" style="justify-content:center;margin-top:6px">${achievements.map((a) => `<span class="badge badge-gold">${icon('award', { size: 11 })} ${escapeHtml(a.title)}</span>`).join('')}</div>` : ''}
      <p class="tiny faint">The game itself is saved in your history. Accuracy appears only after you run Game analysis.</p>
    </div>`;
  openModal({
    title: complete ? 'Encounter complete' : 'Encounter result',
    subtitle: journey ? `${journey.region.name} · ${journey.mission.name}` : '',
    body,
    actions: [
      { label: 'Back to the map', variant: 'btn-gold', icon: 'map', onClick: () => { location.hash = '#/journey'; } },
      ...(savedRecord?.id ? [{ label: 'Analyse game', variant: 'btn-outline', icon: 'activity', onClick: () => { appRef.pendingAnalysisGameId = savedRecord.id; appRef.navigate('analysis'); } }] : []),
      { label: 'Retry', variant: 'btn-ghost', icon: 'refresh', onClick: () => { startGame({ mode: 'ai', levelId: journey?.mission.level || levelId, color: 'white' }); } }
    ]
  });
}

async function toggle3d() {
  if (!board || !appRef) return;
  const next = !appRef.settings.board3d;
  const ok = await board.setRenderer3d(next);
  if (next && !ok) {
    appRef.settings.board3d = false;
    toast('The 3D board is not available in this browser. The 2D board is still fully playable.', 'warn', { timeout: 4800 });
  } else {
    appRef.settings.board3d = next;
    toast(next ? '3D board on. Drag or tap the same way as before.' : '2D board on.', 'info', { timeout: 2200 });
  }
  appRef.save();
  const button = rootEl?.querySelector('[data-action="render3d"]');
  if (button) {
    button.classList.toggle('btn-gold', Boolean(appRef.settings.board3d));
    button.setAttribute('aria-pressed', String(Boolean(appRef.settings.board3d)));
  }
}
