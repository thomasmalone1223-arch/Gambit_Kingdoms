// A small, honest fallback engine: negamax + quiescence using chess.js for legal moves.
// It is much weaker than Stockfish and is only used when Stockfish cannot load.
import { Chess } from '../vendor/chess.js';

const MATE = 100000;

const PST = {
  p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
};

const VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

function evaluate(game) {
  const board = game.board();
  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let f = 0; f < 8; f += 1) {
      const piece = board[r][f];
      if (!piece) continue;
      const value = VALUES[piece.type];
      const index = piece.color === 'w' ? r * 8 + f : (7 - r) * 8 + f;
      const positional = PST[piece.type]?.[index] || 0;
      score += piece.color === 'w' ? value + positional : -(value + positional);
    }
  }
  return score;
}

function orderMoves(moves) {
  return moves.sort((a, b) => {
    const av = (a.captured ? VALUES[a.captured] * 10 - VALUES[a.piece] : 0) + (a.promotion ? 800 : 0) + (a.san?.includes('+') ? 40 : 0);
    const bv = (b.captured ? VALUES[b.captured] * 10 - VALUES[b.piece] : 0) + (b.promotion ? 800 : 0) + (b.san?.includes('+') ? 40 : 0);
    return bv - av;
  });
}

class SearchTimeout extends Error {}

function quiesce(game, alpha, beta, side, depth, ctx) {
  ctx.nodes += 1;
  const stand = evaluate(game) * (side === 'w' ? 1 : -1);
  if (stand >= beta) return beta;
  if (stand > alpha) alpha = stand;
  if (depth <= 0) return alpha;
  const captures = orderMoves(game.moves({ verbose: true }).filter((m) => m.captured || m.promotion));
  for (const move of captures) {
    game.move(move);
    const score = -quiesce(game, -beta, -alpha, side === 'w' ? 'b' : 'w', depth - 1, ctx);
    game.undo();
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(game, depth, alpha, beta, side, ply, ctx) {
  ctx.nodes += 1;
  if (ctx.nodes % 512 === 0 && performance.now() > ctx.deadline) throw new SearchTimeout();
  if (game.isCheckmate()) return -MATE + ply;
  if (game.isDraw() || game.isStalemate() || game.isThreefoldRepetition() || game.isInsufficientMaterial()) return 0;
  if (depth === 0) return quiesce(game, alpha, beta, side, 2, ctx);

  const moves = orderMoves(game.moves({ verbose: true }));
  if (!moves.length) return game.isCheckmate() ? -MATE + ply : 0;
  let best = -Infinity;
  for (const move of moves) {
    game.move(move);
    const score = -negamax(game, depth - 1, -beta, -alpha, side === 'w' ? 'b' : 'w', ply + 1, ctx);
    game.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

function rootSearch(game, depth, deadline) {
  const side = game.turn();
  let best = null;
  let bestScore = -Infinity;
  const results = [];
  const moves = orderMoves(game.moves({ verbose: true }));
  for (const move of moves) {
    game.move(move);
    const ctx = { nodes: 0, deadline };
    let score;
    try {
      score = -negamax(game, depth - 1, -Infinity, Infinity, side === 'w' ? 'b' : 'w', 1, ctx);
    } catch (error) {
      game.undo();
      if (error instanceof SearchTimeout) throw error;
      throw error;
    }
    game.undo();
    results.push({ move, score });
    if (score > bestScore) { bestScore = score; best = move; }
  }
  results.sort((a, b) => b.score - a.score);
  return { best, bestScore, results, side };
}

self.onmessage = (event) => {
  const { id, fen, depth = 2, movetime = 1000, multiPV = 3 } = event.data || {};
  if (!id) return;
  const game = new Chess(fen);
  const started = performance.now();
  let search;
  try {
    search = rootSearch(game, Math.max(1, Math.min(4, depth)), started + Math.min(movetime, 3500));
  } catch (error) {
    // Time ran out mid-search: return a legal move from a cheap root ordering.
    const fallbackMoves = orderMoves(game.moves({ verbose: true }));
    if (!fallbackMoves.length) {
      self.postMessage({ id, type: 'result', bestMove: null, lines: [] });
      return;
    }
    self.postMessage({ id, type: 'result', bestMove: fallbackMoves[0].from + fallbackMoves[0].to + (fallbackMoves[0].promotion || ''), lines: [{ cp: 0, pv: [fallbackMoves[0].from + fallbackMoves[0].to + (fallbackMoves[0].promotion || '')], depth: 1 }] });
    return;
  }
  const lines = search.results.slice(0, multiPV).map(({ move, score }) => ({
    cp: Math.round(Math.max(-2000, Math.min(2000, score))),
    mate: Math.abs(score) > MATE - 100 ? (score > 0 ? 1 : -1) : null,
    pv: [move.from + move.to + (move.promotion || '')],
    depth: depth
  }));
  self.postMessage({
    id,
    type: 'info',
    multipv: 1,
    depth,
    cp: lines[0]?.cp ?? 0,
    pv: lines[0]?.pv ?? []
  });
  self.postMessage({
    id,
    type: 'result',
    bestMove: search.best ? search.best.from + search.best.to + (search.best.promotion || '') : null,
    lines,
    elapsed: performance.now() - started
  });
};
