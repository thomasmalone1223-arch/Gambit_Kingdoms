// Personal chess teacher: engine-backed move review + concrete, rule-based coaching.
//
// Design notes:
// - Analysis is done by the shared EngineService (Stockfish in a worker, or the
//   clearly-labelled built-in fallback). Evaluations are cached per FEN.
// - Tactical/positional explanations come from chess.js positions, not from
//   invented data. If the engine is unavailable the panel says so and only uses
//   board rules (hanging pieces, checks, pins, structure).
// - A centipawn loss is an engine measure. It is never presented as a human rating.
//
// Public API (used by js/views/play.js):
//   const coach = new PlayCoach({ app, root, mode, onEval });
//   coach.afterMove({ game, move, fenBefore, fenAfter, color, isPlayer });
//   coach.explainPosition(game, color);
//   coach.showHint({ from, to, san });
//   coach.noteGameOver('Checkmate — you win');
//   coach.setMode('intermediate'); coach.reset(); coach.destroy();

import { Chess } from '../vendor/chess.js';
import { icon } from './icons.js';
import { PIECE_NAMES, PIECE_VALUES, clamp, escapeHtml } from './utils.js';

const FILES = 'abcdefgh';
const CENTER = ['d4', 'e4', 'd5', 'e5'];
const MATE_VALUE = 100000;
const MAX_FEED = 12;
const MODES = ['beginner', 'intermediate', 'advanced'];

const MODE_COPY = {
  beginner: {
    label: 'Beginner',
    intro: 'I will warn you when a piece is in danger, explain why a move loses material, and show you a safer try.',
    status: 'Plain-language coaching',
    more: 'piece safety, development, centre control and basic mates'
  },
  intermediate: {
    label: 'Intermediate',
    intro: 'I will name the tactic, point out the weak pawn or piece, and explain the plan behind the move.',
    status: 'Tactics and plans',
    more: 'forks, pins, pawn structure, development and strategic plans'
  },
  advanced: {
    label: 'Advanced',
    intro: 'I will show the engine line, candidate moves, evaluation swings and the long-term positional factors.',
    status: 'Engine-level study',
    more: 'calculation, candidate moves, exchanges, plans and engine analysis'
  }
};

const CLASS_LABEL = {
  best: 'Best move',
  good: 'Good move',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
  info: 'Position report',
  hint: 'Hint'
};

const LEVEL_ELO = {
  beginner: 400, easy: 600, casual: 800, intermediate: 1000, club: 1200,
  advanced: 1400, strong: 1600, expert: 1800, master: 2000, grandmaster: 2400
};

// The stylesheet is linked from index.html in the finished app. This runtime
// fallback keeps the panel styled if the teacher is mounted on its own.
function ensureTeacherStyles() {
  if (typeof document === 'undefined') return;
  const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
  if (links.some((link) => link.href.includes('teacher.css') || link.dataset.teacherCss === 'true')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('../css/teacher.css', import.meta.url).href;
  link.dataset.teacherCss = 'true';
  document.head.append(link);
}

const KNIGHT_DELTAS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KING_DELTAS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ALL_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const other = (color) => (color === 'w' ? 'b' : 'w');
const colorName = (color) => (color === 'w' ? 'White' : 'Black');
const pieceName = (type) => PIECE_NAMES[type] || 'piece';
const valueOf = (type) => (type === 'k' ? 100 : PIECE_VALUES[type] || 0);
const capitalize = (text) => String(text || '').charAt(0).toUpperCase() + String(text || '').slice(1);

function isSquare(value) {
  return typeof value === 'string' && /^[a-h][1-8]$/.test(value);
}

function safeGame(game) {
  if (!game) return null;
  try {
    if (game instanceof Chess) return new Chess(game.fen());
    if (typeof game.fen === 'function') return new Chess(game.fen());
    if (typeof game === 'string') return new Chess(game);
  } catch {
    return null;
  }
  return null;
}

function boardMap(game) {
  const map = {};
  if (!game) return map;
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell) map[cell.square] = { square: cell.square, type: cell.type, color: cell.color };
    }
  }
  return map;
}

function findKing(game, color) {
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell && cell.type === 'k' && cell.color === color) return cell.square;
    }
  }
  return null;
}

function materialFor(game, color) {
  let total = 0;
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell && cell.color === color && cell.type !== 'k') total += valueOf(cell.type);
    }
  }
  return total;
}

function fullMoveNumber(fen) {
  const number = Number((fen || '').split(' ')[5]);
  return Number.isFinite(number) && number > 0 ? number : 1;
}

function phaseOf(fenOrGame) {
  const fen = typeof fenOrGame === 'string' ? fenOrGame : fenOrGame?.fen?.() || '';
  const placement = fen.split(' ')[0] || '';
  let nonPawn = 0;
  let queens = 0;
  for (const char of placement) {
    const lower = char.toLowerCase();
    if (lower === 'q') queens += 1;
    if (lower !== 'p' && lower !== 'k' && /[a-z]/.test(lower)) nonPawn += 1;
  }
  const moveNumber = fullMoveNumber(fen);
  if (nonPawn <= 4 || (queens === 0 && nonPawn <= 8) || moveNumber >= 50) return 'endgame';
  if (queens === 2 && moveNumber <= 12) return 'opening';
  return 'middlegame';
}

function attacksFrom(game, square) {
  const piece = game.get(square);
  if (!piece) return [];
  const color = piece.color;
  const file = FILES.indexOf(square[0]);
  const rank = Number(square[1]) - 1;
  const out = [];
  const target = (f, r) => {
    if (f < 0 || f > 7 || r < 0 || r > 7) return null;
    return `${FILES[f]}${r + 1}`;
  };
  const add = (f, r, stopOnPiece = true) => {
    const sq = target(f, r);
    if (!sq) return false;
    const occupant = game.get(sq);
    if (occupant && occupant.color === color) return false;
    out.push(sq);
    return stopOnPiece ? !occupant : true;
  };

  if (piece.type === 'p') {
    const direction = color === 'w' ? 1 : -1;
    for (const df of [-1, 1]) {
      const sq = target(file + df, rank + direction);
      if (sq) out.push(sq);
    }
    return out;
  }
  if (piece.type === 'n') {
    for (const [df, dr] of KNIGHT_DELTAS) add(file + df, rank + dr, false);
    return out;
  }
  if (piece.type === 'k') {
    for (const [df, dr] of KING_DELTAS) add(file + df, rank + dr, false);
    return out;
  }
  const dirs = piece.type === 'b' ? BISHOP_DIRS : piece.type === 'r' ? ROOK_DIRS : ALL_DIRS;
  for (const [df, dr] of dirs) {
    let f = file + df;
    let r = rank + dr;
    while (f >= 0 && f <= 7 && r >= 0 && r <= 7) {
      const sq = `${FILES[f]}${r + 1}`;
      const occupant = game.get(sq);
      out.push(sq);
      if (occupant) break;
      f += df;
      r += dr;
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Position analysis helpers (pure, testable)                          */
/* ------------------------------------------------------------------ */

export function findLoosePieces(game, color) {
  if (!game) return [];
  const opponent = other(color);
  const items = [];
  for (const row of game.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color || cell.type === 'k') continue;
      const attackers = game.attackers(cell.square, opponent);
      if (!attackers.length) continue;
      const defenders = game.attackers(cell.square, color);
      const attackerPieces = attackers.map((sq) => game.get(sq)).filter(Boolean);
      const minAttacker = attackerPieces.length ? Math.min(...attackerPieces.map((piece) => valueOf(piece.type))) : 0;
      items.push({
        square: cell.square,
        type: cell.type,
        color,
        attackers,
        defenders,
        attackerPieces,
        minAttacker,
        hanging: defenders.length === 0,
        losingExchange: defenders.length === 0 || minAttacker < valueOf(cell.type) - 0.05
      });
    }
  }
  return items.sort((a, b) => valueOf(b.type) - valueOf(a.type));
}

export function findPins(game, targetColor) {
  if (!game) return [];
  const enemy = other(targetColor);
  const map = boardMap(game);
  const results = [];
  const seen = new Set();

  for (const [origin, piece] of Object.entries(map)) {
    if (piece.color !== enemy || !['b', 'r', 'q'].includes(piece.type)) continue;
    const dirs = piece.type === 'b' ? BISHOP_DIRS : piece.type === 'r' ? ROOK_DIRS : ALL_DIRS;
    for (const [df, dr] of dirs) {
      let file = FILES.indexOf(origin[0]) + df;
      let rank = Number(origin[1]) + dr;
      const line = [];
      while (file >= 0 && file <= 7 && rank >= 1 && rank <= 8) {
        line.push(`${FILES[file]}${rank}`);
        file += df;
        rank += dr;
      }
      let front = null;
      let back = null;
      for (const square of line) {
        const target = map[square];
        if (!target) continue;
        if (target.color === targetColor) {
          if (!front) front = { ...target, square };
          else { back = { ...target, square }; break; }
        } else break;
      }
      if (!front || !back || front.type === 'k') continue;
      const frontValue = valueOf(front.type);
      const backValue = valueOf(back.type);
      const absolute = back.type === 'k';
      if (!absolute && (frontValue < 3 || frontValue >= backValue)) continue;
      if (!absolute && backValue <= frontValue) continue;
      const key = `${origin}:${front.square}:${back.square}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        kind: 'pin',
        attacker: origin,
        attackerType: piece.type,
        front,
        back,
        absolute
      });
    }
  }

  // Relative skewers: a valuable piece in front, a less valuable piece behind.
  for (const [origin, piece] of Object.entries(map)) {
    if (piece.color !== enemy || !['b', 'r', 'q'].includes(piece.type)) continue;
    const dirs = piece.type === 'b' ? BISHOP_DIRS : piece.type === 'r' ? ROOK_DIRS : ALL_DIRS;
    for (const [df, dr] of dirs) {
      let file = FILES.indexOf(origin[0]) + df;
      let rank = Number(origin[1]) + dr;
      let front = null;
      let back = null;
      while (file >= 0 && file <= 7 && rank >= 1 && rank <= 8) {
        const sq = `${FILES[file]}${rank}`;
        const target = map[sq];
        if (target) {
          if (target.color !== targetColor) break;
          if (!front) front = { ...target, square: sq };
          else { back = { ...target, square: sq }; break; }
        }
        file += df;
        rank += dr;
      }
      if (!front || !back || front.type === 'k' || back.type === 'k') continue;
      if (valueOf(front.type) > valueOf(back.type) && valueOf(back.type) >= 3) {
        const key = `skewer:${origin}:${front.square}:${back.square}`;
        if (seen.has(key)) continue;
        seen.add(key);
        results.push({
          kind: 'skewer',
          attacker: origin,
          attackerType: piece.type,
          front,
          back,
          absolute: false
        });
      }
    }
  }
  return results;
}

export function findMateInOne(game) {
  if (!game) return [];
  const clone = new Chess(game.fen());
  const found = [];
  const moves = clone.moves({ verbose: true });
  for (const move of moves) {
    clone.move(move);
    if (clone.isCheckmate()) {
      found.push({ from: move.from, to: move.to, promotion: move.promotion, san: move.san });
    }
    clone.undo();
  }
  return found;
}

export function findHangingPieces(game, color) {
  return findLoosePieces(game, color).filter((piece) => piece.hanging);
}

function findForkTargets(game, square, color) {
  const piece = game.get(square);
  if (!piece || piece.color !== color || piece.type === 'k') return [];
  const targets = attacksFrom(game, square)
    .map((sq) => game.get(sq))
    .filter((target) => target && target.color !== color && (target.type === 'k' || valueOf(target.type) >= 3));
  const unique = [];
  const seen = new Set();
  for (const target of targets) {
    if (!seen.has(target.square)) { seen.add(target.square); unique.push(target); }
  }
  return unique;
}

function findDiscoveredAttack(beforeGame, afterGame, move, color) {
  if (!beforeGame || !afterGame || !move) return null;
  const before = boardMap(beforeGame);
  const after = boardMap(afterGame);
  const dirsFor = (type) => (type === 'b' ? BISHOP_DIRS : type === 'r' ? ROOK_DIRS : ALL_DIRS);
  for (const [square, piece] of Object.entries(after)) {
    if (piece.color !== color || !['b', 'r', 'q'].includes(piece.type)) continue;
    if (!before[square] || before[square].type !== piece.type) continue;
    for (const [df, dr] of dirsFor(piece.type)) {
      let file = FILES.indexOf(square[0]) + df;
      let rank = Number(square[1]) + dr;
      while (file >= 0 && file <= 7 && rank >= 1 && rank <= 8) {
        const target = `${FILES[file]}${rank}`;
        const targetPiece = after[target];
        if (targetPiece) {
          if (targetPiece.color === color) break;
          if (targetPiece.type === 'k' || valueOf(targetPiece.type) >= 3) {
            const fromPasses = isBetween(square, target, move.from);
            if (fromPasses && before[move.from] && before[move.from].color === color) {
              return {
                slider: square,
                sliderType: piece.type,
                target,
                targetType: targetPiece.type,
                movedFrom: move.from
              };
            }
          }
          break;
        }
        file += df;
        rank += dr;
      }
    }
  }
  return null;
}

function isBetween(start, end, square) {
  if (!start || !end || !square) return false;
  const file = FILES.indexOf(start[0]);
  const rank = Number(start[1]);
  const endFile = FILES.indexOf(end[0]);
  const endRank = Number(end[1]);
  const squareFile = FILES.indexOf(square[0]);
  const squareRank = Number(square[1]);
  const df = Math.sign(endFile - file);
  const dr = Math.sign(endRank - rank);
  let f = file + df;
  let r = rank + dr;
  while (f !== endFile || r !== endRank) {
    if (f === squareFile && r === squareRank) return true;
    f += df;
    r += dr;
  }
  return false;
}

function developmentCount(game, color) {
  const home = color === 'w' ? { b1: 'n', g1: 'n', c1: 'b', f1: 'b' } : { b8: 'n', g8: 'n', c8: 'b', f8: 'b' };
  return Object.entries(home).filter(([square, type]) => {
    const piece = game.get(square);
    return !(piece && piece.type === type && piece.color === color);
  }).length;
}

function centerControl(game, color) {
  const controlled = new Set();
  for (const square of CENTER) {
    if (game.get(square)?.color === color) controlled.add(square);
  }
  for (const row of game.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color) continue;
      for (const square of attacksFrom(game, cell.square)) {
        if (CENTER.includes(square)) controlled.add(square);
      }
    }
  }
  return controlled.size;
}

function kingShield(game, color) {
  const king = findKing(game, color);
  if (!king) return { king: null, shield: 0, openFiles: 0 };
  const file = FILES.indexOf(king[0]);
  const rank = Number(king[1]);
  const direction = color === 'w' ? 1 : -1;
  let shield = 0;
  for (const df of [-1, 0, 1]) {
    const f = file + df;
    if (f < 0 || f > 7) continue;
    const checkRank = rank + direction;
    if (checkRank < 1 || checkRank > 8) continue;
    const piece = game.get(`${FILES[f]}${checkRank}`);
    if (piece && piece.type === 'p' && piece.color === color) shield += 1;
  }
  let openFiles = 0;
  for (const df of [-1, 0, 1]) {
    const f = file + df;
    if (f < 0 || f > 7) continue;
    let ownPawn = false;
    let anyPawn = false;
    for (let r = 1; r <= 8; r += 1) {
      const piece = game.get(`${FILES[f]}${r}`);
      if (piece?.type === 'p') { anyPawn = true; if (piece.color === color) ownPawn = true; }
    }
    if (!ownPawn) openFiles += anyPawn ? 1 : 2;
  }
  return { king, shield, openFiles };
}

function pawnStructure(game, color) {
  const own = [];
  const enemy = [];
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell?.type !== 'p') continue;
      (cell.color === color ? own : enemy).push(cell.square);
    }
  }
  const files = (squares) => squares.map((sq) => FILES.indexOf(sq[0]));
  const ownFiles = files(own);
  const enemyFiles = files(enemy);
  const fileCounts = {};
  for (const f of ownFiles) fileCounts[f] = (fileCounts[f] || 0) + 1;
  const doubled = Object.entries(fileCounts).filter(([, n]) => n > 1).map(([f]) => FILES[Number(f)]);
  const isolated = own.filter((sq) => !ownFiles.some((f) => Math.abs(f - FILES.indexOf(sq[0])) === 1));
  const direction = color === 'w' ? 1 : -1;
  const passed = own.filter((sq) => {
    const f = FILES.indexOf(sq[0]);
    const r = Number(sq[1]);
    return !enemy.some((esq) => {
      const ef = FILES.indexOf(esq[0]);
      const er = Number(esq[1]);
      return Math.abs(ef - f) <= 1 && (er - r) * direction > 0;
    });
  });
  const openFiles = [];
  for (let f = 0; f < 8; f += 1) {
    const whitePawn = own.some((sq) => sq[0] === FILES[f]) || enemy.some((sq) => sq[0] === FILES[f]);
    if (!whitePawn) openFiles.push(FILES[f]);
  }
  return { doubled, isolated, passed, openFiles, own, enemy };
}

function backRankWeakness(game, color) {
  const king = findKing(game, color);
  if (!king) return null;
  const homeRank = color === 'w' ? '1' : '8';
  if (king[1] !== homeRank) return null;
  const file = FILES.indexOf(king[0]);
  const pawnRank = color === 'w' ? 2 : 7;
  let shield = 0;
  for (const df of [-1, 0, 1]) {
    const f = file + df;
    if (f < 0 || f > 7) continue;
    const piece = game.get(`${FILES[f]}${pawnRank}`);
    if (piece?.type === 'p' && piece.color === color) shield += 1;
  }
  if (shield >= 2) return null;
  const enemy = other(color);
  let enemyHeavy = false;
  for (const row of game.board()) {
    for (const cell of row) {
      if (cell && cell.color === enemy && (cell.type === 'r' || cell.type === 'q')) enemyHeavy = true;
    }
  }
  if (!enemyHeavy) return null;
  return { king, shield, rank: homeRank };
}

function materialBalance(game, color) {
  return materialFor(game, color) - materialFor(game, other(color));
}

function detectMoveFeatures(beforeGame, afterGame, move, color) {
  const tags = [];
  const notes = [];
  const add = (tag) => { if (!tags.includes(tag)) tags.push(tag); };
  if (!move || !afterGame) return { tags, notes };
  if (move.captured) {
    add('Capture');
    notes.push(`It captures the ${pieceName(move.captured)} on ${move.to}.`);
  }
  if (move.promotion) { add('Promotion'); notes.push(`The pawn promotes to a ${pieceName(move.promotion)} on ${move.to}.`); }
  if (move.flags?.includes('k') || move.flags?.includes('q')) { add('Castling'); notes.push('The king castles to safety.'); }
  if (afterGame.isCheck() && !afterGame.isCheckmate()) { add('Check'); notes.push('It gives check, so the opponent must respond.'); }
  if (afterGame.isCheckmate()) { add('Checkmate'); notes.push('It is checkmate.'); }
  if (CENTER.includes(move.to)) add('Centre');
  if (move.from && ['b', 'n'].includes(afterGame.get(move.to)?.type) && move.from[1] === (color === 'w' ? '1' : '8')) add('Development');

  const fork = findForkTargets(afterGame, move.to, color);
  if (fork.length >= 2) {
    add('Fork');
    notes.push(`The ${pieceName(afterGame.get(move.to)?.type)} on ${move.to} attacks ${fork.map((target) => `${pieceName(target.type)} on ${target.square}`).join(' and ')}.`);
  }
  const createdPins = findPins(afterGame, other(color)).filter((pin) => pin.attacker === move.to);
  if (createdPins.length) {
    add('Pin');
    const pin = createdPins[0];
    notes.push(`It pins the ${pieceName(pin.front.type)} on ${pin.front.square} to the ${pieceName(pin.back.type)} on ${pin.back.square}.`);
  }
  const discovered = findDiscoveredAttack(beforeGame, afterGame, move, color);
  if (discovered) {
    add('Discovered attack');
    notes.push(`Moving from ${move.from} uncovers the ${pieceName(discovered.sliderType)} on ${discovered.slider} against the ${pieceName(discovered.targetType)} on ${discovered.target}.`);
  }
  const movedPiece = afterGame.get(move.to);
  if (movedPiece && ['q', 'r', 'b'].includes(movedPiece.type)) {
    const skewer = findPins(afterGame, other(color)).find((item) => item.attacker === move.to && item.kind === 'skewer');
    if (skewer) {
      add('Skewer');
      notes.push(`It skewers the ${pieceName(skewer.front.type)} on ${skewer.front.square} and the ${pieceName(skewer.back.type)} on ${skewer.back.square}.`);
    }
  }
  return { tags: [...new Set(tags)].slice(0, 5), notes: [...new Set(notes)].slice(0, 3) };
}

function scanThreats(game, color, { limit = 3 } = {}) {
  if (!game || game.isGameOver()) return [];
  const opponent = other(color);
  const threats = [];
  const turn = game.turn();

  // After the student's move it is the opponent's turn and their legal moves
  // show the threats directly. After the AI's move it is the student's turn, so
  // probe the same position with the opponent to move. Never probe while the
  // student is in check: the turn cannot be passed in an illegal position.
  let threatMover = game;
  if (turn === color && !game.isCheck()) {
    const parts = game.fen().split(' ');
    parts[1] = opponent;
    parts[3] = '-';
    try { threatMover = new Chess(parts.join(' ')); } catch { threatMover = null; }
  }
  const opponentMoves = threatMover?.turn() === opponent ? threatMover.moves({ verbose: true }) : [];

  if (opponentMoves.length) {
    const clone = new Chess(threatMover.fen());
    const mates = [];
    for (const move of opponentMoves) {
      clone.move(move);
      if (clone.isCheckmate()) mates.push(move);
      clone.undo();
    }
    if (mates.length) {
      const mate = mates[0];
      threats.push({
        kind: 'mate',
        severity: 4,
        text: `${colorName(opponent)} threatens ${mate.san} — checkmate.`
      });
    }
  }

  if (game.isCheck() && turn === color) {
    threats.push({ kind: 'check', severity: 3, text: 'You are in check. Deal with the check before anything else.' });
  }

  const captures = new Map();
  for (const move of opponentMoves) {
    if (!move.captured) continue;
    if (!captures.has(move.to)) captures.set(move.to, move);
  }
  for (const piece of findHangingPieces(game, color)) {
    const capture = captures.get(piece.square);
    if (!capture) continue;
    threats.push({
      kind: 'hanging',
      severity: 3,
      squares: [piece.square, capture.from],
      text: `${colorName(opponent)} can win your ${pieceName(piece.type)} on ${piece.square} with ${capture.san}.`
    });
  }

  for (const pin of findPins(game, color)) {
    if (pin.kind !== 'pin') continue;
    if (pin.front.type === 'k') continue;
    threats.push({
      kind: 'pin',
      severity: 2,
      squares: [pin.attacker, pin.front.square, pin.back.square],
      text: `${colorName(opponent)}'s ${pieceName(pin.attackerType)} on ${pin.attacker} pins your ${pieceName(pin.front.type)} on ${pin.front.square} to your ${pieceName(pin.back.type)} on ${pin.back.square}.`
    });
  }

  const backRank = backRankWeakness(game, color);
  if (backRank && phaseOf(game.fen()) !== 'opening') {
    threats.push({
      kind: 'back-rank',
      severity: 2,
      text: `Your king on ${backRank.king} has an exposed back rank. Watch for a rook or queen invasion on rank ${backRank.rank}.`
    });
  }

  const seen = new Set();
  return threats
    .sort((a, b) => b.severity - a.severity)
    .filter((threat) => {
      const key = `${threat.kind}:${(threat.squares || []).join('-')}:${threat.text}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Engine score helpers                                                */
/* ------------------------------------------------------------------ */

function lineOf(result) {
  return result?.lines?.[0] || null;
}

function whiteScore(result, fen) {
  if (!result) return null;
  const line = lineOf(result);
  const turn = (fen || '').split(' ')[1] === 'b' ? 'b' : 'w';
  const sign = turn === 'w' ? 1 : -1;
  if (line && (line.cp != null || line.mate != null)) {
    if (line.mate != null) return sign * (MATE_VALUE - Math.abs(line.mate) * 100) * Math.sign(line.mate || 1);
    return sign * (line.cp ?? 0);
  }
  if (Number.isFinite(result.scoreWhite)) return result.scoreWhite;
  return null;
}

function whiteMate(result, fen) {
  if (!result) return null;
  const line = lineOf(result);
  if (line?.mate != null) {
    const turn = (fen || '').split(' ')[1] === 'b' ? 'b' : 'w';
    return (turn === 'b' ? -1 : 1) * line.mate;
  }
  if (Number.isFinite(result.mateWhite)) return result.mateWhite;
  return null;
}

function scoreForColor(result, fen, color) {
  const score = whiteScore(result, fen);
  if (score == null) return null;
  return color === 'w' ? score : -score;
}

function isMateScore(score) {
  return Number.isFinite(score) && Math.abs(score) > MATE_VALUE - 2000;
}

function classifyLoss(loss, phase, bestScore) {
  if (loss == null) return null;
  const threshold = {
    opening: { inacc: 40, mistake: 110, blunder: 260 },
    middlegame: { inacc: 50, mistake: 120, blunder: 300 },
    endgame: { inacc: 35, mistake: 90, blunder: 220 }
  }[phase] || { inacc: 50, mistake: 120, blunder: 300 };
  const scale = Number.isFinite(bestScore) && bestScore < -600 ? 1.4 : 1;
  if (loss < threshold.inacc * scale) return 'good';
  if (loss < threshold.mistake * scale) return 'inaccuracy';
  if (loss < threshold.blunder * scale) return 'mistake';
  return 'blunder';
}

function formatScore(scoreWhite, mateWhite) {
  if (mateWhite != null) return `M${Math.abs(mateWhite)} ${mateWhite > 0 ? 'for White' : 'for Black'}`;
  if (!Number.isFinite(scoreWhite)) return '—';
  const pawns = scoreWhite / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(2)}`;
}

function formatLoss(loss) {
  if (!Number.isFinite(loss)) return '—';
  if (isMateScore(loss)) return 'a forced mate';
  return `${(loss / 100).toFixed(1)} pawn${Math.abs(loss / 100 - 1) < 0.01 ? '' : 's'}`;
}

function uciParts(uci) {
  if (!uci || uci.length < 4) return null;
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined };
}

function uciToMove(fen, uci) {
  const parts = uciParts(uci);
  if (!parts) return null;
  try {
    const game = new Chess(fen);
    return game.move({ from: parts.from, to: parts.to, promotion: parts.promotion });
  } catch {
    return null;
  }
}

function uciToSan(fen, uci) {
  return uciToMove(fen, uci)?.san || null;
}

function pvToSan(fen, pv, limit = 4) {
  if (!fen || !Array.isArray(pv)) return [];
  const game = new Chess(fen);
  const sans = [];
  for (const uci of pv.slice(0, limit)) {
    const parts = uciParts(uci);
    if (!parts) break;
    try {
      sans.push(game.move({ from: parts.from, to: parts.to, promotion: parts.promotion }).san);
    } catch {
      break;
    }
  }
  return sans;
}

function formatPvLine(fen, sans) {
  if (!fen || !sans.length) return '';
  let turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  let number = fullMoveNumber(fen);
  const parts = [];
  sans.forEach((san) => {
    if (turn === 'w') parts.push(`${number}. ${san}`);
    else parts.push(parts.length ? san : `${number}... ${san}`);
    if (turn === 'b') number += 1;
    turn = other(turn);
  });
  return parts.join(' ');
}

function normalizeUci(uci) {
  return uci ? `${uci.slice(0, 4)}${(uci[4] || '').toLowerCase()}` : '';
}

function bestMoveOf(result) {
  const best = result?.bestMove || lineOf(result)?.pv?.[0] || null;
  return normalizeUci(best);
}

function stripCheckMarks(san) {
  return String(san || '').replace(/[+#!?]+$/g, '');
}

function learnerEstimate(app) {
  const games = (app?.state?.games || []).filter((game) => game?.mode === 'ai' && game?.levelId).slice(0, 12);
  if (!games.length) return { hasData: false, estimate: null, label: 'No finished AI games yet', basis: 'No games to estimate from' };
  const averageOpponent = games.reduce((total, game) => total + (LEVEL_ELO[game.levelId] || 800), 0) / games.length;
  const score = games.reduce((total, game) => total + (game.result === 'win' ? 1 : game.result === 'draw' ? 0.5 : 0), 0) / games.length;
  const raw = averageOpponent + (score - 0.5) * 400;
  const estimate = Math.round(clamp(raw, 300, 2600) / 50) * 50;
  const label = estimate < 800 ? 'building the basics'
    : estimate < 1200 ? 'improving club player'
      : estimate < 1600 ? 'solid club player'
        : estimate < 2000 ? 'strong tournament player' : 'advanced player';
  return {
    hasData: true,
    estimate,
    label,
    score,
    games: games.length,
    basis: `Last ${games.length} AI game${games.length === 1 ? '' : 's'} · estimate only, not an official rating`
  };
}

/* ------------------------------------------------------------------ */
/* PlayCoach                                                          */
/* ------------------------------------------------------------------ */

export class PlayCoach {
  constructor({ app, root, mode = 'beginner', onEval = () => {} }) {
    if (!root) throw new Error('PlayCoach needs a root element');
    ensureTeacherStyles();
    this.app = app;
    this.root = root;
    this.mode = MODES.includes(mode) ? mode : (MODES.includes(app?.settings?.teacherMode) ? app.settings.teacherMode : 'beginner');
    this.onEval = typeof onEval === 'function' ? onEval : () => {};
    this.engineStatus = app?.engine?.status || { state: 'idle', detail: 'Engine not started' };
    this.engineFailures = 0;
    this.engineFailure = false;
    this.engineChecked = false;
    this.engineReady = null;
    this.evalCache = new Map();
    this.pendingEvals = new Map();
    this.seq = 0;
    this.busy = 0;
    this.destroyed = false;
    this.currentGame = null;
    this.currentColor = null;
    this.lastFen = null;
    this.lastGame = null;
    this.seenNotes = new Set();
    this.summary = { reviews: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
    this._offStatus = null;
    this._onFeedClick = null;
    this._build();
    this._bindExternal();
    this.reset();
  }

  /* ---------------- DOM ---------------- */

  _build() {
    this.root.innerHTML = '';
    const set = this.app?.settings?.pieceSet || 'cburnett';
    const panel = document.createElement('div');
    panel.className = 'coach-panel coach-teacher';
    panel.innerHTML = `
      <div class="coach-status-row coach-teacher-head">
        <span class="coach-mode-label">${icon('graduation-cap', { size: 13 })}<span>Your coach</span></span>
        <div class="coach-mode-switch segmented" role="group" aria-label="Teaching mode">
          ${MODES.map((value) => `<button type="button" data-mode="${value}" class="${value === this.mode ? 'active' : ''}" aria-pressed="${value === this.mode}">${MODE_COPY[value].label}</button>`).join('')}
        </div>
      </div>
      <div class="coach-engine-row">
        <span class="coach-analysis-status" data-engine-state="loading">
          <span class="coach-engine-dot"></span>
          <span data-engine-text>Starting engine…</span>
        </span>
        <span class="coach-learner" data-learner></span>
      </div>
      <div class="coach-feed" role="log" aria-live="polite" aria-relevant="additions"></div>
      <div class="coach-foot">
        <span class="coach-foot-note">Engine analysis is a tool. It is not a human rating.</span>
        <button type="button" class="btn btn-sm btn-ghost" data-coach-explain hidden>${icon('info', { size: 14 })} Explain this position</button>
      </div>`;
    this.root.append(panel);
    this.panel = panel;
    this.feed = panel.querySelector('.coach-feed');
    this.engineRow = panel.querySelector('.coach-analysis-status');
    this.engineText = panel.querySelector('[data-engine-text]');
    this.learnerEl = panel.querySelector('[data-learner]');
    this.explainBtn = panel.querySelector('[data-coach-explain]');
    this.modeButtons = Array.from(panel.querySelectorAll('[data-mode]'));

    this.modeButtons.forEach((button) => {
      button.addEventListener('click', () => this.setMode(button.dataset.mode));
    });

    this._onFeedClick = (event) => {
      const arrow = event.target.closest('[data-arrow-from]');
      if (arrow) {
        this.emitArrow(arrow.dataset.arrowFrom, arrow.dataset.arrowTo);
        return;
      }
      if (event.target.closest('[data-coach-explain], [data-note-explain]')) {
        if (this.currentGame) this.explainPosition(this.currentGame, this.currentColor || this.currentGame.turn());
      }
    };
    this.feed.addEventListener('click', this._onFeedClick);
    this.explainBtn.addEventListener('click', () => {
      if (this.currentGame) this.explainPosition(this.currentGame, this.currentColor || this.currentGame.turn());
    });
    this._renderStatus();
    this._renderLearner();
  }

  _bindExternal() {
    if (this.app?.events?.on) {
      this._offStatus = this.app.events.on('engine:status', (status) => {
        this.engineStatus = status || this.engineStatus;
        if (status?.state === 'error') this.engineFailure = true;
        this._renderStatus();
      });
    }
  }

  _renderStatus() {
    if (this.destroyed || !this.engineRow) return;
    let state = 'loading';
    let text = 'Starting engine…';
    if (this.engineFailure || this.engineStatus?.state === 'error') {
      state = 'error';
      text = 'Rule-based coaching · engine unavailable';
    } else if (this.busy > 0) {
      state = 'thinking';
      text = 'Checking your move…';
    } else if (this.engineStatus?.state === 'fallback') {
      state = 'fallback';
      text = 'Built-in engine · limited strength';
    } else if (this.engineStatus?.state === 'ready') {
      state = 'ready';
      text = 'Stockfish 19 ready';
    } else if (this.engineStatus?.state === 'loading') {
      state = 'loading';
      text = 'Starting Stockfish…';
    }
    this.engineRow.dataset.engineState = state;
    if (this.engineText) this.engineText.textContent = text;
    const fallbackNote = this.panel?.querySelector('.coach-foot-note');
    if (fallbackNote) {
      fallbackNote.textContent = state === 'error'
        ? 'No engine evaluation is used. Notes come from board rules only.'
        : state === 'fallback'
          ? 'Fallback engine: weaker than Stockfish. Evaluations are approximate.'
          : 'Engine analysis is a tool. It is not a human rating.';
    }
  }

  _renderLearner() {
    if (!this.learnerEl) return;
    const learner = learnerEstimate(this.app);
    if (!learner.hasData) {
      this.learnerEl.textContent = 'No games yet';
      this.learnerEl.title = 'Play a game against the AI to get a practice estimate. This is never an official rating.';
    } else {
      this.learnerEl.textContent = `≈ ${learner.estimate} practice estimate`;
      this.learnerEl.title = `${learner.basis}.`;
    }
    this.learnerEl.dataset.hasEstimate = String(Boolean(learner.hasData));
  }

  _renderIdle() {
    if (!this.feed) return;
    this.feed.replaceChildren();
    const set = this.app?.settings?.pieceSet || 'cburnett';
    const learner = learnerEstimate(this.app);
    const targetNote = learner.hasData
      ? `<span class="coach-idle-data">Practice estimate ≈ ${learner.estimate}. ${escapeHtml(learner.basis)}.</span>`
      : '<span class="coach-idle-data">No finished AI games yet, so the coaching uses the selected mode only.</span>';
    const div = document.createElement('div');
    div.className = 'coach-empty coach-idle';
    div.innerHTML = `
      <img src="assets/pieces/${set}/wN.svg" alt="" width="34" height="34">
      <strong>Your coach is ready.</strong>
      <p>${escapeHtml(MODE_COPY[this.mode].intro)}</p>
      <p class="coach-idle-list">I check: ${escapeHtml(MODE_COPY[this.mode].more)}.</p>
      ${targetNote}`;
    this.feed.append(div);
    if (this.explainBtn) this.explainBtn.hidden = !this.currentGame;
  }

  /* ---------------- public API ---------------- */

  setMode(mode) {
    if (!MODES.includes(mode)) return;
    this.mode = mode;
    this.modeButtons?.forEach((button) => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (this.app?.settings) {
      this.app.settings.teacherMode = mode;
      this.app.save?.();
    }
    if (!this.feed?.children.length || this.feed.querySelector('.coach-empty')) this._renderIdle();
  }

  reset(game = null, color = null) {
    this.seq += 1;
    this.currentGame = safeGame(game);
    this.currentColor = color || this.currentGame?.turn() || null;
    this.lastFen = this.currentGame?.fen() || null;
    this.lastGame = this.currentGame;
    this.seenNotes.clear();
    this.summary = { reviews: 0, best: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
    this._renderIdle();
    if (this.explainBtn) this.explainBtn.hidden = !this.currentGame;
  }

  async afterMove({ game, move, fenBefore, fenAfter, color, isPlayer = true }) {
    if (this.destroyed || !move || !move.from || !move.to) return null;
    const token = ++this.seq;
    const afterGame = safeGame(game) || (fenAfter ? safeGame(fenAfter) : null);
    const beforeFen = fenBefore || move.before || null;
    const afterFen = fenAfter || afterGame?.fen() || null;
    const beforeGame = beforeFen ? safeGame(beforeFen) : null;
    const playerColor = color === 'b' ? 'b' : 'w';
    const san = move.san || uciToSan(beforeFen, `${move.from}${move.to}${move.promotion || ''}`) || `${move.from}${move.to}`;

    if (afterGame) {
      this.currentGame = afterGame;
      this.currentColor = isPlayer ? playerColor : other(playerColor);
      this.lastFen = afterFen;
      this.lastGame = afterGame;
      if (this.explainBtn) this.explainBtn.hidden = false;
    }

    if (!isPlayer) {
      if (this.destroyed || token !== this.seq) return null;
      const note = this._buildAiNote({ game: afterGame, beforeGame, move, color: playerColor, san });
      if (note) this.push(note);
      if (afterFen) {
        this._cachedEval(afterFen)
          .then((res) => {
            if (!this.destroyed && token === this.seq) this._publishEval(res, afterFen);
          })
          .catch(() => {});
      }
      return { isPlayer: false, classification: null, threats: note?.threat ? [note.threat] : [], notes: note ? [note] : [] };
    }

    this.busy += 1;
    this._renderStatus();
    try {
      let beforeRes = null;
      let afterRes = null;
      if (beforeFen && afterFen) {
        [beforeRes, afterRes] = await Promise.all([
          this._cachedEval(beforeFen),
          this._cachedEval(afterFen)
        ]);
      }
      if (this.destroyed || token !== this.seq) return null;
      const assessment = this._buildPlayerAssessment({
        beforeGame, afterGame, move, san, color: playerColor, beforeFen, afterFen, beforeRes, afterRes
      });
      if (assessment.note) this.push(assessment.note);
      return assessment.result;
    } finally {
      this.busy = Math.max(0, this.busy - 1);
      this._renderStatus();
    }
  }

  async explainPosition(game, color) {
    if (this.destroyed) return null;
    const position = safeGame(game);
    if (!position) return null;
    const token = ++this.seq;
    const studentColor = color === 'b' ? 'b' : color === 'w' ? 'w' : position.turn();
    this.currentGame = position;
    this.currentColor = studentColor;
    this.lastFen = position.fen();
    this.lastGame = position;
    if (this.explainBtn) this.explainBtn.hidden = false;
    this.busy += 1;
    this._renderStatus();
    try {
      const res = await this._cachedEval(position.fen());
      if (this.destroyed || token !== this.seq) return null;
      const note = this._buildPositionNote(position, studentColor, res);
      this.push(note);
      return note;
    } finally {
      this.busy = Math.max(0, this.busy - 1);
      this._renderStatus();
    }
  }

  showHint({ from, to, san } = {}) {
    if (this.destroyed || !isSquare(from) || !isSquare(to)) return;
    const moveSan = san || (this.lastFen ? uciToSan(this.lastFen, `${from}${to}`) : null) || `${from}${to}`;
    const game = this.lastFen ? safeGame(this.lastFen) : null;
    let best = null;
    if (game) {
      try {
        const moveInput = { from, to };
        if (game.get(from)?.type === 'p' && (to[1] === '8' || to[1] === '1')) moveInput.promotion = 'q';
        best = game.move(moveInput);
        if (!best) return;
      } catch {
        best = null;
      }
    }
    if (game && !best) return;
    const moverColor = this.currentColor || (game ? other(game.turn()) : 'w');
    const reason = best ? this._hintReason(best, game, moverColor, this.mode) : 'Look for the most forcing move: checks, captures and threats.';
    const tags = best ? this._hintTags(best, game, moverColor) : [];
    const note = {
      key: `hint:${from}${to}:${this.lastFen || ''}`,
      classification: 'hint',
      title: 'A practical try',
      san: moveSan,
      text: `<p>${escapeHtml(reason)}</p>`,
      tags,
      better: null,
      threat: null,
      evalText: null,
      pv: null,
      actions: [{ label: 'Draw the arrow', from, to }],
      isAi: false
    };
    this.push(note);
    this.emitArrow(from, to);
    this._renderStatus();
  }

  noteGameOver(resultText = 'Game over') {
    if (this.destroyed) return;
    const reviewed = this.summary.reviews;
    const parts = [];
    if (reviewed) {
      const good = this.summary.best + this.summary.good;
      parts.push(`I reviewed ${reviewed} of your moves with the engine.`);
      parts.push(`${good} ${good === 1 ? 'was' : 'were'} best or good, ${this.summary.inaccuracy} ${this.summary.inaccuracy === 1 ? 'was an inaccuracy' : 'were inaccuracies'}, ${this.summary.mistake} ${this.summary.mistake === 1 ? 'was a mistake' : 'were mistakes'} and ${this.summary.blunder} ${this.summary.blunder === 1 ? 'was a blunder' : 'were blunders'}.`);
    } else {
      parts.push('No moves were reviewed with the engine in this game.');
    }
    const note = {
      key: `gameover:${Date.now()}`,
      classification: 'info',
      title: resultText,
      san: '',
      text: `<p>${escapeHtml(parts.join(' '))}</p><p><a class="link" href="#/analysis">Open Game analysis</a> for every move, accuracy and the critical moments.</p>`,
      tags: [],
      better: null,
      threat: null,
      evalText: null,
      pv: null,
      isAi: false
    };
    this.push(note, { allowDuplicate: true });
    this.currentGame = null;
    if (this.explainBtn) this.explainBtn.hidden = true;
  }

  destroy() {
    this.destroyed = true;
    this.seq += 1;
    if (this._offStatus) this._offStatus();
    if (this._onFeedClick) this.feed?.removeEventListener('click', this._onFeedClick);
    this.root.innerHTML = '';
  }

  emitArrow(from, to) {
    if (!isSquare(from) || !isSquare(to)) return;
    this.app?.events?.emit('coach:arrow', { from, to });
  }

  /* ---------------- engine ---------------- */

  async _ensureEngine() {
    if (this.enginePromise) return this.enginePromise;
    if (this.engineChecked) return this.engineReady;
    this.engineChecked = true;
    this.enginePromise = (async () => {
      try {
        await this.app.ensureAnalysisEngine();
        const status = this.app.engine?.status;
        const state = status?.state;
        this.engineReady = state === 'ready' || state === 'fallback';
        if (this.engineReady) {
          this.engineStatus = status;
        } else if (!state || state === 'error') {
          this.engineFailure = true;
          this.engineStatus = status || { state: 'error', detail: 'Engine unavailable' };
        }
      } catch {
        this.engineReady = false;
        this.engineFailure = true;
      }
      this._renderStatus();
      return this.engineReady;
    })();
    return this.enginePromise;
  }

  async _cachedEval(fen) {
    if (!fen) return null;
    if (this.evalCache.has(fen)) return this.evalCache.get(fen);
    if (this.pendingEvals.has(fen)) return this.pendingEvals.get(fen);
    const promise = (async () => {
      const ready = await this._ensureEngine();
      if (!ready) return null;
      try {
        const result = await this.app.engine.analyse(fen, { depth: 10, movetime: 700, multiPV: 1 });
        if (!result?.lines?.length) return null;
        this.evalCache.set(fen, result);
        if (this.evalCache.size > 120) {
          const oldest = this.evalCache.keys().next().value;
          this.evalCache.delete(oldest);
        }
        return result;
      } catch (error) {
        console.warn('Coach analysis failed:', error);
        this.engineFailures += 1;
        if (this.engineFailures >= 2) {
          this.engineFailure = true;
          this._renderStatus();
        }
        return null;
      }
    })();
    this.pendingEvals.set(fen, promise);
    try {
      return await promise;
    } finally {
      this.pendingEvals.delete(fen);
    }
  }

  _publishEval(result, fen) {
    if (!result) return;
    const scoreWhite = whiteScore(result, fen);
    const mateWhite = whiteMate(result, fen);
    if (scoreWhite == null) return;
    const payload = {
      fen,
      scoreWhite,
      mateWhite,
      depth: lineOf(result)?.depth ?? result.depth ?? null,
      source: this.engineStatus?.state === 'fallback' ? 'fallback' : 'stockfish'
    };
    try { this.onEval(payload); } catch { /* ignore UI callback errors */ }
    this.app?.events?.emit('coach:eval', payload);
  }

  _engineLabel() {
    if (this.engineFailure || this.engineStatus?.state === 'error') return 'Board analysis';
    if (this.engineStatus?.state === 'fallback') return 'Fallback engine';
    return 'Stockfish';
  }

  /* ---------------- assessment ---------------- */

  _buildPlayerAssessment({ beforeGame, afterGame, move, san, color, beforeFen, afterFen, beforeRes, afterRes }) {
    const phase = phaseOf(beforeFen || afterFen);
    const learnedScore = learnerEstimate(this.app);
    const bestUci = bestMoveOf(beforeRes);
    const playedUci = normalizeUci(`${move.from}${move.to}${move.promotion || ''}`);
    const bestSan = beforeFen && bestUci ? uciToSan(beforeFen, bestUci) : null;
    const bestLine = lineOf(beforeRes);
    const bestPvSans = beforeFen ? pvToSan(beforeFen, bestLine?.pv || (bestUci ? [bestUci] : []), 4) : [];
    const playedScore = scoreForColor(afterRes, afterFen, color);
    const bestScore = scoreForColor(beforeRes, beforeFen, color);
    const isBest = Boolean(bestUci && playedUci && bestUci === playedUci) || Boolean(bestSan && stripCheckMarks(bestSan) === stripCheckMarks(san));
    let loss = null;
    if (bestScore != null && playedScore != null) {
      loss = Math.max(0, bestScore - playedScore);
      if (bestScore >= MATE_VALUE - 2000 && playedScore < MATE_VALUE - 2000) loss = Math.max(loss, MATE_VALUE - 1000);
      if (loss > MATE_VALUE) loss = MATE_VALUE;
    }
    const classification = isBest ? 'best' : classifyLoss(loss, phase, bestScore);
    const threats = afterGame ? scanThreats(afterGame, color) : [];
    const features = afterGame ? detectMoveFeatures(beforeGame, afterGame, move, color) : { tags: [], notes: [] };
    const punishSans = afterFen && afterRes ? pvToSan(afterFen, lineOf(afterRes)?.pv || [], 3) : [];
    const bestReason = beforeFen && bestUci ? this._bestMoveReason({ beforeFen, bestUci, color, mode: this.mode, loss }) : null;
    const tags = [...new Set(features.tags)];
    if (threats.some((t) => t.kind === 'hanging')) tags.push('Hanging piece');
    if (threats.some((t) => t.kind === 'mate')) tags.push('Mate threat');
    if (loss != null && isBest === false && bestReason?.text) tags.push('Better move available');

    const evalWhite = whiteScore(afterRes, afterFen);
    const mateWhite = whiteMate(afterRes, afterFen);
    const title = CLASS_LABEL[classification] || 'Coach note';
    const intro = this._assessmentText({
      classification, loss, phase, color, san, beforeGame, afterGame, move, beforeFen, afterFen,
      threats, features, bestSan, bestPvSans, punishSans, bestScore, playedScore, evalWhite, mateWhite, learner: learnedScore
    });
    const better = !isBest && bestSan && bestReason
      ? {
        san: bestSan,
        reason: bestReason.text,
        from: uciParts(bestUci)?.from,
        to: uciParts(bestUci)?.to
      }
      : null;
    const evalText = evalWhite != null ? formatScore(evalWhite, mateWhite) : null;
    const pv = this.mode === 'advanced'
      ? (bestPvSans.length ? formatPvLine(beforeFen, bestPvSans) : '')
      : (punishSans.length && ['mistake', 'blunder'].includes(classification) ? formatPvLine(afterFen, punishSans) : '');
    const note = {
      key: `review:${afterFen || san}:${playedUci}`,
      classification: classification || 'info',
      title,
      san,
      text: intro.html,
      tags: tags.slice(0, 5),
      better,
      threat: ['inaccuracy', 'mistake', 'blunder'].includes(classification) ? (threats[0]?.text || null) : null,
      evalText,
      pv,
      badge: this._engineLabel(),
      actions: better ? [{ label: `Show ${bestSan}`, from: better.from, to: better.to }] : [],
      isAi: false
    };
    if (!classification) {
      note.title = 'Board check';
      note.text = `<p>${escapeHtml(this._fallbackText({ san, threats, features, mode: this.mode }))}</p>`;
    }
    if (classification) {
      this.summary.reviews += 1;
      this.summary[classification] += 1;
    }
    if (afterFen) this._publishEval(afterRes, afterFen);
    return {
      result: {
        classification: classification || null,
        label: CLASS_LABEL[classification] || 'Note',
        cpLoss: loss == null ? null : Math.round(loss),
        loss,
        phase,
        engineUsed: Boolean(bestScore != null && playedScore != null),
        bestMove: bestSan ? { san: bestSan, from: better?.from || uciParts(bestUci)?.from, to: better?.to || uciParts(bestUci)?.to, line: bestPvSans } : null,
        themes: tags,
        threats: threats.map((threat) => threat.text),
        evalAfter: evalText,
        text: intro.plain,
        note
      },
      note
    };
  }

  _assessmentText(ctx) {
    const {
      classification, loss, phase, color, san, afterGame, move, beforeFen, afterFen, threats, features,
      bestSan, bestPvSans, punishSans, bestScore, evalWhite, mateWhite, learner
    } = ctx;
    const mode = this.mode;
    const student = 'your';
    const opp = colorName(other(color));
    const paragraphs = [];
    const parts = [];
    const add = (text) => { if (text) paragraphs.push(text); };
    const pushPlain = (text) => parts.push(text);
    const bestLine = formatPvLine(beforeFen, bestPvSans.slice(0, 3));
    const punishLine = formatPvLine(afterFen, punishSans.slice(0, 3));
    const hasThreat = threats.length > 0;
    const mainThreat = threats[0]?.text;
    const isBad = ['inaccuracy', 'mistake', 'blunder'].includes(classification);
    const engineLabel = this.engineFailure ? 'board rules' : 'the engine';

    if (classification === 'best') {
      if (mode === 'beginner') {
        add(`<p><b>${escapeHtml(san)}</b> is a good move. ${features.notes[0] ? escapeHtml(capitalize(features.notes[0])) : 'It keeps your pieces active and safe.'}</p>`);
      } else if (mode === 'intermediate') {
        add(`<p><b>${escapeHtml(san)}</b> is the engine's top choice. ${features.notes[0] ? escapeHtml(capitalize(features.notes[0])) : 'It improves your position without creating a weakness.'}${bestLine ? ` The main line is <span class="coach-pv">${escapeHtml(bestLine)}</span>.` : ''}</p>`);
      } else {
        add(`<p><b>${escapeHtml(san)}</b> is exact. ${features.notes[0] ? escapeHtml(capitalize(features.notes[0])) : 'It keeps the evaluation stable.'}${evalWhite != null ? ` Evaluation: <b>${escapeHtml(formatScore(evalWhite, mateWhite))}</b>.` : ''}${bestLine ? ` Engine line: <span class="coach-pv">${escapeHtml(bestLine)}</span>.` : ''}</p>`);
      }
      if (hasThreat && threats[0].severity >= 3) {
        add(`<p>Even so, ${escapeHtml(mainThreat.charAt(0).toLowerCase() + mainThreat.slice(1))}</p>`);
      }
      pushPlain(`Good move ${san}.` + (bestLine ? ` The engine line continues ${bestLine}.` : ''));
    } else if (!classification) {
      return { html: `<p>${escapeHtml(this._fallbackText({ san, threats, features, mode }))}</p>`, plain: `Note on ${san}.` };
    } else if (isBad) {
      const severity = classification;
      if (mode === 'beginner') {
        if (severity === 'blunder') add(`<p><b>${escapeHtml(san)}</b> is a blunder. ${mainThreat ? 'Look at the warning below.' : 'This move gives the opponent a big advantage.'}</p>`);
        else if (severity === 'mistake') add(`<p><b>${escapeHtml(san)}</b> is a mistake. ${mainThreat ? 'Look at the warning below.' : 'It gives the opponent a real chance.'}</p>`);
        else add(`<p><b>${escapeHtml(san)}</b> is an inaccuracy. It does not lose immediately, but the position gets a little harder.</p>`);
        add(`<p>Before you move, check: are any of ${student} pieces undefended? Is the opponent threatening check or a capture?</p>`);
      } else {
        const lossText = loss != null ? ` It gives up about <b>${formatLoss(loss)}</b> in the engine's evaluation.` : '';
        if (severity === 'blunder') add(`<p><b>${escapeHtml(san)}</b> is a blunder.${lossText}</p>`);
        else if (severity === 'mistake') add(`<p><b>${escapeHtml(san)}</b> is a mistake.${lossText}</p>`);
        else add(`<p><b>${escapeHtml(san)}</b> is an inaccuracy.${lossText} The idea is not losing, but a more precise move keeps the advantage.</p>`);
        if (punishLine && (severity === 'mistake' || severity === 'blunder')) {
          add(`<p>${escapeHtml(opp)}'s best answer starts <span class="coach-pv">${escapeHtml(punishLine)}</span>, according to ${escapeHtml(engineLabel)}.</p>`);
        }
        const positional = this._positionalSummary(afterGame, color, mode);
        if (positional && mode === 'advanced') add(`<p>${escapeHtml(positional)}</p>`);
      }
      if (mode === 'advanced' && learner.hasData) {
        add(`<p class="coach-advice">At your practice estimate of about ${learner.estimate}, the most useful habit here is to check forcing moves and loose pieces before every move.</p>`);
      }
      if (bestScore != null && bestScore < -600) {
        add(`<p>The position was already difficult. That does not make the move good, but saving small resources is still useful.</p>`);
      }
      pushPlain(`Your move ${san} was ${CLASS_LABEL[classification].toLowerCase()}. ${mainThreat || ''} ${bestSan ? `Better was ${bestSan}.` : ''}`.trim());
    } else {
      // Good but not the engine's first choice.
      if (mode === 'beginner') {
        add(`<p><b>${escapeHtml(san)}</b> is a reasonable move. ${mainThreat ? escapeHtml(capitalize(mainThreat)) : 'It keeps your pieces safe.'}</p>`);
      } else {
        add(`<p><b>${escapeHtml(san)}</b> is solid${loss != null && loss >= 10 ? `, though it concedes about ${formatLoss(loss)} of engine evaluation` : ''}. ${bestSan ? `The engine's first choice is <b>${escapeHtml(bestSan)}</b>.` : ''}${upgradeSentence(mode, phase)}</p>`);
      }
      if (hasThreat) add(`<p>${escapeHtml(capitalize(mainThreat))}</p>`);
      if (bestPvSans.length && mode !== 'beginner') add(`<p>One continuation to study: <span class="coach-pv">${escapeHtml(bestLine)}</span>.</p>`);
      pushPlain(`${san} is a good move. ${bestSan ? `${bestSan} was the engine's top choice.` : ''}`);
    }

    if (threats.length > 1 && mode !== 'beginner') {
      const extra = threats.slice(1, 2).map((threat) => escapeHtml(threat.text)).join(' ');
      if (extra && !paragraphs.some((p) => p.includes(extra))) add(`<p>${extra}</p>`);
    }
    return { html: paragraphs.join(''), plain: parts.join(' ') };
  }

  _buildAiNote({ game, beforeGame, move, color, san }) {
    if (!game) return null;
    const opponent = color;
    const studentColor = other(color);
    const features = detectMoveFeatures(beforeGame, game, move, color);
    const threats = scanThreats(game, studentColor).filter((threat) => threat.kind !== 'check');
    const meaningful = features.notes.length || threats.length || game.isCheck() || game.isGameOver();
    if (!meaningful) return null;
    const oppName = colorName(opponent);
    const parts = [];
    const tags = [...features.tags];
    const featureNotes = features.notes.filter((note) => !note.startsWith('It gives check'));
    const featureText = featureNotes[0] ? escapeHtml(capitalize(featureNotes[0])) : '';
    if (game.isCheckmate()) {
      parts.push(`<p><b>${escapeHtml(san)}</b> is checkmate. ${oppName} finished the game.</p>`);
    } else {
      if (game.isCheck()) parts.push(`<p><b>${escapeHtml(san)}</b> gives check. You must move the king, block the check, or capture the checking piece.</p>`);
      if (this.mode === 'beginner') {
        if (featureText) parts.push(`<p>${oppName} played <b>${escapeHtml(san)}</b>. ${featureText}</p>`);
        else if (!game.isCheck()) parts.push(`<p>${oppName} played <b>${escapeHtml(san)}</b>. Look at the piece that just moved and ask what it attacks.</p>`);
      } else {
        const idea = featureText || (game.isCheck() ? '' : `${oppName} improves coordination and prepares the next step.`);
        if (idea) parts.push(`<p>${oppName} played <b>${escapeHtml(san)}</b>. ${idea}${this.mode === 'advanced' ? ' Track the new squares this piece controls before you choose a reply.' : ''}</p>`);
      }
      if (game.isGameOver() && !game.isCheckmate()) {
        parts.push(`<p>The game is over: ${game.isDraw() ? 'the position is a draw.' : 'no legal moves remain.'}</p>`);
      }
    }
    const threatText = threats[0]?.text;
    if (threatText) parts.push(`<p>${escapeHtml(capitalize(threatText))}</p>`);
    if (this.mode === 'advanced' && game) {
      const summary = this._positionalSummary(game, studentColor, 'advanced');
      if (summary) parts.push(`<p>${escapeHtml(summary)}</p>`);
    }
    return {
      key: `ai:${game.fen()}:${san}`,
      classification: 'info',
      title: `${oppName} played`,
      san,
      text: parts.join(''),
      tags: tags.slice(0, 4),
      better: null,
      threat: null,
      evalText: null,
      pv: null,
      badge: 'Board check',
      actions: [],
      isAi: true
    };
  }

  _buildPositionNote(game, color, res) {
    const mode = this.mode;
    const phase = phaseOf(game.fen());
    const material = materialBalance(game, color);
    const dev = developmentCount(game, color);
    const center = centerControl(game, color);
    const pawns = pawnStructure(game, color);
    const shield = kingShield(game, color);
    const threats = scanThreats(game, color);
    const ownMates = game.turn() === color ? findMateInOne(game) : [];
    const opponentMates = game.turn() !== color ? findMateInOne(game) : [];
    const bestUci = bestMoveOf(res);
    const bestSan = bestUci ? uciToSan(game.fen(), bestUci) : null;
    const bestPv = pvToSan(game.fen(), lineOf(res)?.pv || [], 4);
    const evalWhite = whiteScore(res, game.fen());
    const mateWhite = whiteMate(res, game.fen());
    const parts = [];
    const add = (html) => parts.push(html);

    const materialText = Math.abs(material) < 0.2
      ? 'Material is level.'
      : material > 0
        ? `You are ahead by about ${Math.round(material * 10) / 10} points of material.`
        : `You are behind by about ${Math.round(Math.abs(material) * 10) / 10} points of material.`;
    add(`<p>${escapeHtml(materialText)} ${escapeHtml(this._positionalSummary(game, color, 'advanced') || '')}</p>`);

    const structureText = this._pawnText(pawns, color);
    if (structureText) add(`<p>${escapeHtml(structureText)}</p>`);

    if (shield.shield <= 1) {
      add(`<p>Your king on ${escapeHtml(shield.king || 'the board')} has ${shield.shield === 0 ? 'no pawn cover' : 'only one pawn in front'}. ${shield.openFiles > 0 ? 'There are open files near the king; keep heavy pieces ready to defend.' : 'Be careful about opening lines near the king.'}</p>`);
    } else {
      add(`<p>Your king on ${escapeHtml(shield.king || 'the board')} has ${shield.shield} pawn${shield.shield === 1 ? '' : 's'} in front. Keep that cover intact unless there is a concrete reason to push.</p>`);
    }

    if (dev < 2 && phase === 'opening') {
      add(`<p>${dev === 0 ? 'None' : `Only ${dev}`} of your minor pieces have left their starting squares. Finish development before you start an attack.</p>`);
    } else if (center >= 3) {
      add(`<p>You control ${center} of the four central squares. Use that space to move your pieces to better squares.</p>`);
    }

    for (const threat of threats.slice(0, 2)) add(`<p><b>Watch out:</b> ${escapeHtml(threat.text)}</p>`);
    if (ownMates.length) add(`<p><b>You have a mate in one:</b> ${escapeHtml(ownMates[0].san)}. Play it if it is legal and safe.</p>`);
    else if (opponentMates.length) add(`<p><b>Danger:</b> ${colorName(game.turn())} threatens ${escapeHtml(opponentMates[0].san)} mate. Stop it now.</p>`);

    if (bestSan) {
      add(`<p>${mode === 'beginner' ? `A good next step is <b>${escapeHtml(bestSan)}</b>.` : `The engine's first choice is <b>${escapeHtml(bestSan)}</b>${bestPv.length > 1 ? `, with the line <span class="coach-pv">${escapeHtml(formatPvLine(game.fen(), bestPv))}</span>` : ''}.`}</p>`);
    } else {
      const plan = this._planText(game, color);
      if (plan) add(`<p>${escapeHtml(plan)}</p>`);
    }
    if (mode === 'advanced' && evalWhite != null) {
      add(`<p>Engine evaluation: <b>${escapeHtml(formatScore(evalWhite, mateWhite))}</b>. The score is not a human rating.</p>`);
    }

    const note = {
      key: `position:${game.fen()}`,
      classification: 'info',
      title: 'Position report',
      san: '',
      text: parts.join(''),
      tags: [],
      better: null,
      threat: null,
      evalText: evalWhite != null ? formatScore(evalWhite, mateWhite) : null,
      pv: mode === 'advanced' && bestPv.length ? formatPvLine(game.fen(), bestPv) : null,
      badge: this._engineLabel(),
      actions: bestUci ? [{ label: 'Show engine move', from: uciParts(bestUci)?.from, to: uciParts(bestUci)?.to }] : [],
      isAi: false
    };
    this._publishEval(res, game.fen());
    return note;
  }

  /* ---------------- text helpers ---------------- */

  _positionalSummary(game, color, mode = 'intermediate') {
    if (!game) return '';
    const dev = developmentCount(game, color);
    const center = centerControl(game, color);
    const pawns = pawnStructure(game, color);
    const shield = kingShield(game, color);
    const pieces = [];
    if (mode === 'advanced') {
      pieces.push(`Development ${dev}/4`);
      pieces.push(`centre control ${center}/4`);
      if (pawns.doubled.length) pieces.push(`doubled pawns on ${pawns.doubled.join(', ')}`);
      if (pawns.isolated.length) pieces.push(`isolated pawn on ${pawns.isolated[0]}`);
      if (pawns.passed.length) pieces.push(`passed pawn on ${pawns.passed[0]}`);
      pieces.push(`king cover ${shield.shield}`);
      return `${pieces.join(' · ')}.`;
    }
    if (dev < 2) return 'Your development is not finished.';
    if (pawns.isolated.length) return `Your pawn on ${pawns.isolated[0]} is isolated and can become a target.`;
    if (pawns.doubled.length) return `You have doubled pawns on the ${pawns.doubled[0]}-file; they are less flexible.`;
    if (center >= 3) return 'You have good central control.';
    return '';
  }

  _pawnText(pawns, color) {
    if (!pawns) return '';
    const items = [];
    if (pawns.doubled.length) items.push(`doubled pawns on the ${pawns.doubled.join(' and ')}-files`);
    if (pawns.isolated.length) items.push(`an isolated pawn on ${pawns.isolated[0]}`);
    if (pawns.passed.length) items.push(`a passed pawn on ${pawns.passed[0]}`);
    if (!items.length) return '';
    return `${capitalize(items.join(', '))}. ${pawns.passed.length ? 'Passed pawns are worth pushing, but only with support.' : 'Try to give those pawns piece support or trade them off.'}`;
  }

  _planText(game, color) {
    const map = boardMap(game);
    const weak = [];
    for (const [square, piece] of Object.entries(map)) {
      if (piece.color !== color || piece.type === 'k' || piece.type === 'p') continue;
      const moves = piece.type === 'n' || piece.type === 'b' || piece.type === 'r' || piece.type === 'q'
        ? attacksFrom(game, square).length
        : 0;
      if (moves <= 2) weak.push({ square, piece, moves });
    }
    if (weak.length) {
      const target = weak[0];
      return `Your ${pieceName(target.piece.type)} on ${target.square} has few good squares. Improve its position before you start a new attack.`;
    }
    const king = findKing(game, color);
    return king ? `Keep your king on ${king} safe, improve your least active piece, and look for forcing moves before quiet ones.` : '';
  }

  _fallbackText({ san, threats, features, mode }) {
    const bits = [];
    bits.push(`I cannot use the engine right now, so this note comes from board rules.`);
    if (features?.notes?.length) bits.push(capitalize(features.notes[0]));
    if (threats?.length) bits.push(capitalize(threats[0].text));
    if (!features?.notes?.length && !threats?.length) {
      bits.push(`${san} is legal and does not leave an undefended piece that can be captured immediately.`);
      bits.push(mode === 'beginner' ? 'Check every piece before you move.' : 'Look for checks, captures and threats, then compare the resulting positions.');
    }
    return bits.join(' ');
  }

  _hintReason(move, game, color, mode) {
    const features = detectMoveFeatures(null, game, move, color);
    const target = move.captured ? `the ${pieceName(move.captured)} on ${move.to}` : null;
    if (move.flags?.includes('k') || move.flags?.includes('q')) return 'It castles your king to safety and connects the rooks.';
    if (features.tags.includes('Fork')) return features.notes[0] || 'It creates a fork.';
    if (features.tags.includes('Pin')) return features.notes[0] || 'It creates a pin.';
    if (features.tags.includes('Check')) return 'It gives check, so your opponent must respond and you gain time.';
    if (target) return `It captures ${target}. Check that the piece is not defended before you play it.`;
    if (CENTER.includes(move.to)) return 'It puts a piece or pawn in the centre and increases your control of key squares.';
    return mode === 'beginner'
      ? 'It improves a piece and keeps your position safe. Check that nothing is left undefended after it.'
      : 'It improves your worst-placed piece and keeps the position coordinated.';
  }

  _hintTags(move, game, color) {
    const tags = [];
    if (move.captured) tags.push('Capture');
    if (move.flags?.includes('k') || move.flags?.includes('q')) tags.push('Castling');
    if (game?.isCheck()) tags.push('Check');
    if (CENTER.includes(move.to)) tags.push('Centre');
    return tags;
  }

  _bestMoveReason({ beforeFen, bestUci, color, mode, loss }) {
    if (!beforeFen || !bestUci) return null;
    const game = safeGame(beforeFen);
    const parts = uciParts(bestUci);
    if (!game || !parts) return null;
    let move = null;
    try {
      const moveInput = { from: parts.from, to: parts.to };
      if (parts.promotion) moveInput.promotion = parts.promotion;
      move = game.move(moveInput);
    } catch {
      return null;
    }
    const after = game; // game now contains the best move, which is exactly what we inspect
    const features = detectMoveFeatures(null, after, move, color);
    const saved = findLoosePieces(safeGame(beforeFen), color).some((piece) => piece.square === move.from);
    let text = '';
    if (move.flags?.includes('k') || move.flags?.includes('q')) text = 'it castles the king to safety and connects the rooks.';
    else if (features.tags.includes('Fork')) text = features.notes[0]?.replace(/^It /, 'it ') || 'it creates a fork.';
    else if (features.tags.includes('Pin')) text = features.notes[0]?.replace(/^It /, 'it ') || 'it creates a pin.';
    else if (features.tags.includes('Check')) text = 'it gives check and forces the opponent to respond.';
    else if (move.captured) text = `it takes the ${pieceName(move.captured)} on ${move.to}.`;
    else if (saved) text = `it moves your attacked ${pieceName(after.get(move.to)?.type || 'piece')} out of danger.`;
    else if (features.tags.includes('Development')) text = 'it develops a piece toward the centre.';
    else if (CENTER.includes(move.to)) text = 'it increases your control of the centre.';
    else if (CENTER.includes(move.from)) text = 'it keeps the central tension and improves your pieces.';
    else text = 'it improves your least active piece and keeps the position coordinated.';
    if (mode === 'advanced' && Number.isFinite(loss) && loss > 0) {
      text += isMateScore(loss)
        ? ' The engine sees a forced mate after it.'
        : ` The engine rates it about ${formatLoss(loss)} better than the move you played.`;
    }
    if (!text.endsWith('.')) text += '.';
    return { text: capitalize(text), move, features };
  }

  /* ---------------- feed ---------------- */

  push(note, { allowDuplicate = false } = {}) {
    if (!this.feed || !note || this.destroyed) return;
    if (note.key && this.seenNotes.has(note.key) && !allowDuplicate) return;
    if (note.key) this.seenNotes.add(note.key);
    const article = this._createNoteElement(note);
    const body = this.feed.closest('.play-side-body');
    const wasNearBottom = !body || body.scrollHeight - body.scrollTop - body.clientHeight < 60;
    const empty = this.feed.querySelector('.coach-empty');
    if (empty) empty.remove();
    this.feed.append(article);
    while (this.feed.children.length > MAX_FEED) this.feed.firstElementChild?.remove();
    if (wasNearBottom) {
      const target = body || this.feed;
      target.scrollTo({ top: target.scrollHeight, behavior: 'smooth' });
    }
  }

  _createNoteElement(note) {
    const article = document.createElement('article');
    const cls = ['coach-note', `class-${note.classification || 'info'}`];
    if (note.isAi) cls.push('is-ai');
    article.className = cls.join(' ');
    if (note.key) article.dataset.key = note.key;

    const head = `
      <div class="coach-note-head">
        <span class="coach-severity-dot"></span>
        <strong>${escapeHtml(note.title)}</strong>
        ${note.san ? `<span class="coach-move">${escapeHtml(note.san)}</span>` : ''}
        ${note.badge ? `<span class="badge badge-outline">${escapeHtml(note.badge)}</span>` : ''}
      </div>`;
    const text = note.text ? `<div class="coach-text">${note.text}</div>` : '';
    const threat = note.threat && note.classification !== 'best'
      ? `<div class="coach-threats"><strong>Watch out:</strong> ${escapeHtml(note.threat)}</div>`
      : '';
    const tags = note.tags?.length
      ? `<div class="coach-tags">${note.tags.map((tag) => `<span class="badge badge-outline">${escapeHtml(tag)}</span>`).join('')}</div>`
      : '';
    const better = note.better
      ? `<div class="coach-better"><span>Better:</span> <b>${escapeHtml(note.better.san)}</b><span>${escapeHtml(note.better.reason)}</span></div>`
      : '';
    const actions = note.actions?.length
      ? `<div class="coach-note-actions">${note.actions.map((action) => `
          <button type="button" class="btn btn-sm btn-ghost" data-arrow-from="${escapeHtml(action.from || '')}" data-arrow-to="${escapeHtml(action.to || '')}">
            ${icon('move', { size: 14 })}<span>${escapeHtml(action.label)}</span>
          </button>`).join('')}
          <button type="button" class="btn btn-sm btn-ghost" data-note-explain>${icon('info', { size: 14 })}<span>Explain</span></button>
        </div>`
      : '';
    const evalRow = note.evalText || note.pv
      ? `<div class="coach-eval-row">
          ${icon('activity', { size: 13 })}
          ${note.evalText ? `<span class="eval-chip">${escapeHtml(note.evalText)}</span>` : ''}
          ${note.pv ? `<span class="coach-pv">${escapeHtml(note.pv)}</span>` : ''}
        </div>`
      : '';
    article.innerHTML = `${head}${text}${threat}${tags}${better}${actions}${evalRow}`;
    return article;
  }
}

function upgradeSentence(mode, phase) {
  if (mode === 'beginner') return '';
  if (phase === 'opening') return ' In the opening, development and king safety matter most.';
  if (phase === 'endgame') return ' In the endgame, activate the king and push passed pawns.';
  return ' Look for a move that improves your worst-placed piece.';
}
