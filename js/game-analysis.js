// Engine-backed game analysis: PGN parsing, honest metrics and report building.
// All evaluations come from the engine. Nothing here invents ratings or accuracy.
import { Chess } from '../vendor/chess.js';
import { START_FEN, clamp, uid } from './utils.js';

export const PRESETS = {
  quick: { id: 'quick', label: 'Quick', depth: 9, movetime: 280, note: 'Fast scan' },
  standard: { id: 'standard', label: 'Standard', depth: 12, movetime: 450, note: 'Recommended' },
  deep: { id: 'deep', label: 'Deep', depth: 15, movetime: 900, note: 'Slower, stricter' }
};

export const CLASS_META = {
  best: { label: 'Best', tone: 'best', symbol: '★' },
  excellent: { label: 'Excellent', tone: 'excellent', symbol: '!' },
  good: { label: 'Good', tone: 'good', symbol: '✓' },
  inaccuracy: { label: 'Inaccuracy', tone: 'inaccuracy', symbol: '?!' },
  mistake: { label: 'Mistake', tone: 'mistake', symbol: '?' },
  blunder: { label: 'Blunder', tone: 'blunder', symbol: '??' },
  unassessed: { label: 'Not assessed', tone: 'unassessed', symbol: '–' }
};

export const METHOD_NOTE =
  'Move accuracy uses a win-probability model (sigmoid constant 0.00368208) applied to engine evaluations. ' +
  'Accuracy and centipawn loss are training estimates, not an Elo rating.';

const MATE = 100000;
const CACHE_LIMIT = 3000;
const evalCache = new Map();

/* ------------------------------------------------------------------ */
/* Score helpers                                                       */
/* ------------------------------------------------------------------ */

export function cpToWin(cp) {
  if (!Number.isFinite(cp)) return 50;
  const limited = clamp(cp, -1000, 1000);
  return 100 / (1 + Math.exp(-0.00368208 * limited));
}

export function winProbability(scoreWhite, mateWhite) {
  if (mateWhite !== null && mateWhite !== undefined && Number.isFinite(mateWhite)) {
    if (mateWhite === 0) return 50;
    return mateWhite > 0 ? 100 : 0;
  }
  return cpToWin(scoreWhite);
}

export function formatScore(scoreWhite, mateWhite) {
  if (mateWhite !== null && mateWhite !== undefined && Number.isFinite(mateWhite)) {
    return `${mateWhite > 0 ? '+' : '−'}M${Math.abs(mateWhite)}`;
  }
  if (!Number.isFinite(scoreWhite)) return '—';
  const pawns = scoreWhite / 100;
  return `${pawns >= 0 ? '+' : '−'}${Math.abs(pawns).toFixed(2)}`;
}

export function formatScoreFor(scoreWhite, mateWhite, color) {
  if (mateWhite !== null && mateWhite !== undefined && Number.isFinite(mateWhite)) {
    const value = color === 'b' ? -mateWhite : mateWhite;
    return `${value > 0 ? '+' : '−'}M${Math.abs(value)}`;
  }
  if (!Number.isFinite(scoreWhite)) return '—';
  const value = (color === 'b' ? -scoreWhite : scoreWhite) / 100;
  return `${value >= 0 ? '+' : '−'}${Math.abs(value).toFixed(2)}`;
}

export function accuracyFromWinLoss(winLoss) {
  const loss = Math.max(0, Number(winLoss) || 0);
  return clamp(103.1668 * Math.exp(-0.04354 * loss) - 3.1669, 0, 100);
}

export function classifyMove({ winLoss, cpLoss = 0, playedUci = null, bestUci = null } = {}) {
  if (bestUci && playedUci && bestUci === playedUci) return 'best';
  if (winLoss === null || winLoss === undefined || !Number.isFinite(winLoss)) return null;
  if (winLoss < 2) return 'excellent';
  if (winLoss < 5) return 'good';
  if (winLoss < 10) return 'inaccuracy';
  if (winLoss < 20) return 'mistake';
  return 'blunder';
}

export function phaseFor(fen, ply = 0) {
  let chess;
  try { chess = new Chess(fen); } catch { return 'middlegame'; }
  const board = chess.board().flat().filter(Boolean);
  const nonPawn = board.filter((piece) => piece.type !== 'p' && piece.type !== 'k').length;
  if (nonPawn <= 10) return 'endgame';
  if (ply < 20) return 'opening';
  return 'middlegame';
}

export const PHASE_META = {
  opening: { label: 'Opening', note: 'First 10 moves (estimated)' },
  middlegame: { label: 'Middlegame', note: 'After move 10, before the endgame' },
  endgame: { label: 'Endgame', note: 'Ten or fewer non-pawn pieces (estimated)' }
};

function moverWin(position, color) {
  if (!position || !position.assessed) return null;
  const white = winProbability(position.scoreWhite, position.mateWhite);
  return color === 'w' ? white : 100 - white;
}

function moverCp(position, color) {
  if (!position || !position.assessed) return null;
  if (position.mateWhite !== null && position.mateWhite !== undefined) {
    const mate = color === 'w' ? position.mateWhite : -position.mateWhite;
    return mate > 0 ? 1000 : -1000;
  }
  const cp = color === 'w' ? position.scoreWhite : -position.scoreWhite;
  return clamp(cp, -1000, 1000);
}

function round(value, digits = 1) {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/* ------------------------------------------------------------------ */
/* PGN and saved games                                                 */
/* ------------------------------------------------------------------ */

function splitPgnChunks(text) {
  const normalized = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];
  const lines = normalized.split('\n');
  const starts = [];
  let seenMovetext = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*\[Event\s+"/i.test(line)) {
      if (i === 0 || seenMovetext) {
        starts.push(i);
        seenMovetext = false;
      }
    } else if (line.trim() && !line.trim().startsWith('[')) {
      seenMovetext = true;
    }
  }
  if (!starts.length) return [normalized];
  if (starts[0] !== 0) starts.unshift(0);
  return starts
    .map((start, index) => lines.slice(start, starts[index + 1] ?? lines.length).join('\n').trim())
    .filter(Boolean);
}

function parseHeaders(pgn) {
  const headers = {};
  for (const match of pgn.matchAll(/^\s*\[(\w+)\s+"([^"]*)"\]/gm)) headers[match[1]] = match[2];
  return headers;
}

function normalizeResult(value) {
  if (['1-0', '0-1', '1/2-1/2', '*'].includes(value)) return value;
  if (value === '½-½') return '1/2-1/2';
  return null;
}

function inferResult(chess) {
  if (chess.isCheckmate()) return chess.turn() === 'b' ? '1-0' : '0-1';
  if (chess.isDraw() || chess.isStalemate()) return '1/2-1/2';
  return '*';
}

function parsePgnChunk(chunk, index = 0) {
  const headers = parseHeaders(chunk);
  const chess = new Chess();
  try {
    chess.loadPgn(chunk, { strict: false });
  } catch (error) {
    const label = headers.Event ? `“${headers.Event}”` : `game ${index + 1}`;
    throw new Error(`Invalid PGN in ${label}: ${error.message}`);
  }
  const moves = chess.history({ verbose: true });
  const startFen = moves[0]?.before || headers.FEN || START_FEN;
  try {
    // Validate the starting position even when the game has no moves.
    new Chess(startFen);
  } catch {
    throw new Error(`Invalid FEN in ${headers.Event ? `“${headers.Event}”` : `game ${index + 1}`}.`);
  }
  if (!moves.length && !headers.FEN) {
    throw new Error(`No moves found in ${headers.Event ? `“${headers.Event}”` : `game ${index + 1}`}.`);
  }
  const fens = [startFen, ...moves.map((move) => move.after)];
  const white = headers.White && headers.White !== '?' ? headers.White : 'White';
  const black = headers.Black && headers.Black !== '?' ? headers.Black : 'Black';
  return {
    id: uid('pgn'),
    source: 'pgn',
    pgn: chunk,
    headers,
    moves,
    sans: moves.map((move) => move.san),
    fens,
    startFen,
    result: normalizeResult(headers.Result) || inferResult(chess),
    white,
    black,
    label: `${white} vs ${black}`,
    event: headers.Event || '',
    date: headers.Date || '',
    moveCount: moves.length
  };
}

export function parsePgnGames(text) {
  const chunks = splitPgnChunks(text);
  if (!chunks.length) throw new Error('Paste a PGN game first.');
  const games = [];
  const errors = [];
  chunks.forEach((chunk, index) => {
    try {
      games.push(parsePgnChunk(chunk, index));
    } catch (error) {
      errors.push(error.message);
    }
  });
  if (!games.length) throw new Error(errors[0] || 'No valid PGN game was found.');
  return { games, errors };
}

export function loadSavedGame(record) {
  if (!record) throw new Error('Game not found.');
  let game;
  if (record.pgn && String(record.pgn).trim()) {
    const parsed = parsePgnGames(record.pgn);
    game = parsed.games[0];
  } else if (Array.isArray(record.movesSan) && record.movesSan.length) {
    const chess = new Chess(record.startFen || START_FEN);
    const moves = [];
    for (const san of record.movesSan) {
      let move;
      try { move = chess.move(san); } catch { move = null; }
      if (!move) throw new Error(`The saved game contains an invalid move: ${san}`);
      moves.push(move);
    }
    const startFen = moves[0]?.before || record.startFen || START_FEN;
    game = {
      id: record.id || uid('saved'),
      source: 'saved',
      pgn: record.pgn || '',
      headers: {},
      moves,
      sans: moves.map((move) => move.san),
      fens: [startFen, ...moves.map((move) => move.after)],
      startFen,
      result: normalizeResult(record.result) || inferResult(chess),
      white: 'White',
      black: 'Black',
      label: 'Saved game',
      event: '',
      date: record.date || '',
      moveCount: moves.length
    };
  } else {
    throw new Error('This game has no PGN or moves to analyse.');
  }

  const playerColor = record.playerColor === 'b' ? 'b' : record.playerColor === 'w' ? 'w' : null;
  let result = normalizeResult(record.result);
  if (!result && record.result === 'win') result = playerColor === 'b' ? '0-1' : '1-0';
  if (!result && record.result === 'loss') result = playerColor === 'b' ? '1-0' : '0-1';
  if (!result && record.result === 'draw') result = '1/2-1/2';
  if (!result) result = game.result;

  const levelName = record.levelName || record.level || record.difficulty || '';
  let label = game.label;
  if (record.mode === 'ai' && playerColor) {
    const opponent = levelName ? `Stockfish · ${levelName}` : 'Stockfish';
    label = playerColor === 'w' ? `You vs ${opponent}` : `${opponent} vs You`;
  } else if (record.mode === 'local') {
    label = 'Local game';
  }

  return {
    ...game,
    id: record.id || game.id,
    record,
    playerColor,
    result,
    reason: record.reason || '',
    mode: record.mode || 'saved',
    levelName,
    label,
    date: record.date || game.date,
    white: record.mode === 'ai' && playerColor === 'b' ? (levelName || 'Stockfish') : (record.mode === 'ai' ? 'You' : game.white),
    black: record.mode === 'ai' && playerColor === 'w' ? (levelName || 'Stockfish') : (record.mode === 'ai' ? 'You' : game.black)
  };
}

/* ------------------------------------------------------------------ */
/* Engine analysis                                                     */
/* ------------------------------------------------------------------ */

function terminalInfo(fen) {
  let chess;
  try { chess = new Chess(fen); } catch { return { assessed: false, error: 'Invalid position' }; }
  if (chess.isCheckmate()) {
    const winner = chess.turn() === 'w' ? 'b' : 'w';
    return {
      assessed: true,
      terminal: 'checkmate',
      scoreWhite: winner === 'w' ? MATE : -MATE,
      mateWhite: winner === 'w' ? 1 : -1,
      bestMove: null,
      pv: [],
      depth: 0
    };
  }
  if (chess.isStalemate()) return { assessed: true, terminal: 'stalemate', scoreWhite: 0, mateWhite: null, bestMove: null, pv: [], depth: 0 };
  if (chess.isInsufficientMaterial()) return { assessed: true, terminal: 'insufficient material', scoreWhite: 0, mateWhite: null, bestMove: null, pv: [], depth: 0 };
  if (chess.isThreefoldRepetition()) return { assessed: true, terminal: 'threefold repetition', scoreWhite: 0, mateWhite: null, bestMove: null, pv: [], depth: 0 };
  if (chess.isDrawByFiftyMoves()) return { assessed: true, terminal: 'fifty-move rule', scoreWhite: 0, mateWhite: null, bestMove: null, pv: [], depth: 0 };
  return null;
}

function uciToSan(fen, uci) {
  if (!uci || uci.length < 4) return null;
  try {
    const chess = new Chess(fen);
    const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return move?.san || null;
  } catch {
    return null;
  }
}

function pvToSan(fen, pv = [], limit = 8) {
  const out = [];
  let chess;
  try { chess = new Chess(fen); } catch { return out; }
  for (const uci of pv.slice(0, limit)) {
    try {
      const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      if (!move) break;
      out.push(move.san);
    } catch {
      break;
    }
  }
  return out;
}

function cacheKey(fen, preset, fallback) {
  return `${preset.depth}|${preset.movetime}|${fallback ? 'fb' : 'sf'}|${fen}`;
}

function storeCache(key, value) {
  if (evalCache.size >= CACHE_LIMIT) {
    const first = evalCache.keys().next().value;
    if (first) evalCache.delete(first);
  }
  evalCache.set(key, value);
}

function usingFallbackAnalysis(app) {
  return Boolean(app?.engine?.usingFallback || app?.engine?.fallbackAnalysis);
}

function engineLabel(app) {
  return usingFallbackAnalysis(app)
    ? 'Built-in fallback engine (limited strength)'
    : 'Stockfish 19 (lite, single-threaded)';
}

export async function analysePositions(app, { fens, preset = 'standard', onProgress, signal } = {}) {
  const config = PRESETS[preset] || PRESETS.standard;
  if (!Array.isArray(fens) || !fens.length) throw new Error('There are no positions to analyse.');
  if (typeof app.ensureAnalysisEngine === 'function') await app.ensureAnalysisEngine();
  else await app.ensureEngine();
  if (!app.engine) throw new Error('The chess engine is not available.');

  const fallback = usingFallbackAnalysis(app);
  const results = new Array(fens.length).fill(null);
  const errors = [];
  let aborted = false;
  let engineDone = 0;
  let processed = 0;
  let consecutiveErrors = 0;
  const engineTotal = fens.filter((fen) => !terminalInfo(fen)).length;
  const started = Date.now();

  const onAbort = () => {
    aborted = true;
    try { app.engine.stopAnalysis(); } catch { /* ignore */ }
  };
  signal?.addEventListener('abort', onAbort);

  const reportProgress = () => {
    const elapsed = Date.now() - started;
    const remaining = Math.max(0, engineTotal - engineDone);
    const etaMs = engineDone >= 2 ? Math.round((elapsed / engineDone) * remaining) : null;
    onProgress?.({ done: processed, total: fens.length, engineDone, engineTotal, etaMs, aborted });
  };

  reportProgress();

  for (let index = 0; index < fens.length; index += 1) {
    if (aborted || signal?.aborted) { aborted = true; break; }
    const fen = fens[index];
    const terminal = terminalInfo(fen);
    if (terminal) {
      results[index] = { fen, ...terminal };
      processed += 1;
      reportProgress();
      continue;
    }

    const key = cacheKey(fen, config, fallback);
    const cached = evalCache.get(key);
    if (cached) {
      results[index] = { ...cached, fen };
      engineDone += 1;
      processed += 1;
      consecutiveErrors = 0;
      reportProgress();
      continue;
    }

    try {
      const response = await app.engine.analyse(fen, {
        depth: config.depth,
        movetime: config.movetime,
        multiPV: 1
      });
      if (aborted || signal?.aborted) { aborted = true; break; }
      const bestMove = response?.bestMove || null;
      const pv = response?.bestLine?.pv || response?.lines?.[0]?.pv || [];
      const value = {
        fen,
        assessed: true,
        terminal: null,
        scoreWhite: Number.isFinite(response?.scoreWhite) ? response.scoreWhite : 0,
        mateWhite: response?.mateWhite ?? null,
        bestMove,
        pv: pv.slice(0, 10),
        depth: response?.depth || config.depth,
        engine: fallback ? 'fallback' : 'stockfish'
      };
      storeCache(key, value);
      results[index] = value;
      consecutiveErrors = 0;
    } catch (error) {
      if (aborted || signal?.aborted) { aborted = true; break; }
      consecutiveErrors += 1;
      errors.push({ fen, message: error?.message || 'Engine analysis failed' });
      results[index] = { fen, assessed: false, error: error?.message || 'Engine analysis failed' };
      if (consecutiveErrors >= 3) {
        errors.push({ fen, message: 'Analysis stopped after three engine errors.' });
        break;
      }
    }

    engineDone += 1;
    processed += 1;
    reportProgress();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  signal?.removeEventListener('abort', onAbort);
  const complete = !aborted && results.every((position) => position && position.assessed);
  return {
    positions: results,
    complete,
    aborted,
    errors,
    config: { ...config },
    engine: engineLabel(app),
    fallback,
    elapsedMs: Date.now() - started
  };
}

/* ------------------------------------------------------------------ */
/* Report building                                                     */
/* ------------------------------------------------------------------ */

function summarizeMoves(reports, color) {
  const moves = reports.filter((report) => report.color === color && report.classification);
  const counts = { best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, assessed: moves.length };
  for (const move of moves) counts[move.classification] += 1;
  const accuracy = moves.length ? round(moves.reduce((sum, move) => sum + move.accuracy, 0) / moves.length, 1) : null;
  const acpl = moves.length ? round(moves.reduce((sum, move) => sum + Math.min(1000, move.cpLoss), 0) / moves.length, 0) : null;
  return { accuracy, acpl, counts, moves: moves.length, bestMoves: counts.best };
}

function narrativeFor(report) {
  const side = report.color === 'w' ? 'White' : 'Black';
  const loss = Math.round(report.winLoss);
  const better = report.bestSan ? `The engine's top move was ${report.bestSan}.` : 'The engine found a stronger move.';
  if (report.classification === 'blunder') {
    if (report.mateAfter !== null && report.mateAfter !== undefined) {
      const mateFor = report.color === 'w' ? report.mateAfter < 0 : report.mateAfter > 0;
      if (mateFor) return `${side} played ${report.san}, a blunder. It allows a forced mate. ${better}`;
    }
    return `${side} played ${report.san}, a blunder that gave up about ${loss} percentage points of winning chances. ${better}`;
  }
  if (report.classification === 'mistake') {
    return `${side} played ${report.san}, a mistake. It gave up about ${loss} percentage points of winning chances. ${better}`;
  }
  if (report.classification === 'inaccuracy') {
    return `${side} played ${report.san}, a small inaccuracy (about ${loss} percentage points). ${better}`;
  }
  return `${side} played ${report.san}. ${better}`;
}

export function describeMotif(fen, bestSan) {
  if (!bestSan) return [];
  let chess;
  try { chess = new Chess(fen); } catch { return []; }
  let move;
  try { move = chess.move(bestSan); } catch { return []; }
  if (!move) return [];
  const motifs = [];
  if (chess.isCheckmate()) motifs.push('checkmate');
  else if (chess.inCheck()) motifs.push('check');
  if (move.captured) motifs.push('capture');
  if (move.promotion) motifs.push('promotion');
  return motifs;
}

function buildRecommendations({ summary, phases, opening, missedChances, playerColor }) {
  const recommendations = [];
  const colors = playerColor ? [playerColor] : ['w', 'b'];
  for (const color of colors) {
    const name = playerColor ? 'You' : color === 'w' ? 'White' : 'Black';
    const player = color === 'w' ? summary.white : summary.black;
    if (!player || !player.moves) continue;
    const counts = player.counts;
    if (counts.blunder > 0) {
      recommendations.push(`${name}: ${counts.blunder} blunder${counts.blunder === 1 ? '' : 's'} changed the game. Before each move, scan checks, captures and threats for both sides.`);
    }
    if (counts.mistake > 0) {
      recommendations.push(`${name}: ${counts.mistake} mistake${counts.mistake === 1 ? '' : 's'} cost winning chances. Replay the turning points and name the engine's idea before revealing the line.`);
    }
    if (counts.inaccuracy > 0 && counts.blunder === 0 && counts.mistake === 0) {
      recommendations.push(`${name}: only small inaccuracies were found. Compare your move with the engine's first choice in each critical position.`);
    }
    const phase = phases
      .filter((item) => item[color] && item[color].moves >= 3)
      .sort((a, b) => (a[color].accuracy ?? 100) - (b[color].accuracy ?? 100))[0];
    if (phase && Number.isFinite(phase[color].accuracy) && phase[color].accuracy < 80) {
      recommendations.push(`${name}: ${phase.label.toLowerCase()} accuracy was ${phase[color].accuracy}% over ${phase[color].moves} assessed moves. Practise this phase in Training.`);
    }
    if (Number.isFinite(player.accuracy) && player.accuracy >= 85) {
      recommendations.push(`${name}: ${player.accuracy}% move accuracy. Keep checking forcing moves before you commit; accuracy is an estimate, not a rating.`);
    }
  }
  if (opening) {
    recommendations.push(`Opening: ${opening.name}${opening.eco ? ` (${opening.eco})` : ''}. Compare your moves with the main line in the Opening explorer.`);
  }
  if (missedChances.length) {
    recommendations.push(`${missedChances.length} stronger continuation${missedChances.length === 1 ? ' was' : 's were'} available. Study the positions below and find the forcing move before revealing the engine line.`);
  }
  if (!recommendations.length) {
    recommendations.push('No clear weaknesses were detected at this depth. Increase the depth and re-run to test your moves more strictly.');
  }
  return recommendations;
}

export function buildReport(gameData, raw, { playerColor = null, opening = null } = {}) {
  const positions = raw?.positions || [];
  const moves = gameData?.moves || [];
  const graph = positions.map((position) => {
    if (!position || !position.assessed) return null;
    if (position.mateWhite !== null && position.mateWhite !== undefined) return { c: 0, m: position.mateWhite };
    return { c: Math.round(clamp(position.scoreWhite, -2000, 2000)), m: null };
  });

  const moveReports = moves.map((move, index) => {
    const before = positions[index];
    const after = positions[index + 1];
    const color = move.color;
    const assessed = Boolean(before?.assessed && after?.assessed);
    const playedUci = move.lan || `${move.from}${move.to}${move.promotion || ''}`;
    const bestUci = before?.bestMove || null;
    const bestSan = bestUci ? uciToSan(before.fen, bestUci) : null;
    const bestLineSan = before?.pv?.length ? pvToSan(before.fen, before.pv) : bestSan ? [bestSan] : [];
    let cpLoss = null;
    let winLoss = null;
    let accuracy = null;
    let classification = null;
    let winBefore = null;
    let winAfter = null;

    if (assessed) {
      winBefore = moverWin(before, color);
      winAfter = moverWin(after, color);
      winLoss = Math.max(0, winBefore - winAfter);
      const cpBefore = moverCp(before, color);
      const cpAfter = moverCp(after, color);
      cpLoss = Math.max(0, Math.min(2000, cpBefore - cpAfter));
      if (bestUci && bestUci === playedUci) {
        winLoss = 0;
        cpLoss = 0;
        classification = 'best';
      } else {
        classification = classifyMove({ winLoss, cpLoss, playedUci, bestUci });
      }
      accuracy = accuracyFromWinLoss(winLoss);
    }

    return {
      ply: index + 1,
      moveNumber: Math.floor(index / 2) + 1,
      color,
      san: move.san,
      uci: playedUci,
      from: move.from,
      to: move.to,
      promotion: move.promotion || null,
      captured: move.captured || null,
      fenBefore: before?.fen || move.before,
      fenAfter: after?.fen || move.after,
      phase: phaseFor(before?.fen || move.before, index),
      assessed,
      classification,
      cpLoss,
      winLoss,
      accuracy,
      winBefore,
      winAfter,
      bestUci,
      bestSan,
      bestLineSan,
      evalBefore: before?.assessed ? formatScore(before.scoreWhite, before.mateWhite) : null,
      evalAfter: after?.assessed ? formatScore(after.scoreWhite, after.mateWhite) : null,
      mateBefore: before?.mateWhite ?? null,
      mateAfter: after?.mateWhite ?? null
    };
  });

  const white = summarizeMoves(moveReports, 'w');
  const black = summarizeMoves(moveReports, 'b');
  const assessedReports = moveReports.filter((report) => report.classification);
  const allAccuracy = assessedReports.map((report) => report.accuracy);
  const accuracy = {
    w: white.accuracy,
    b: black.accuracy,
    overall: allAccuracy.length ? round(allAccuracy.reduce((sum, value) => sum + value, 0) / allAccuracy.length, 1) : null
  };
  const counts = { w: white.counts, b: black.counts };
  const blunders = { w: white.counts.blunder, b: black.counts.blunder };
  const mistakes = { w: white.counts.mistake, b: black.counts.mistake };
  const inaccuracies = { w: white.counts.inaccuracy, b: black.counts.inaccuracy };
  const bestMoves = { w: white.counts.best, b: black.counts.best };
  const acpl = { w: white.acpl, b: black.acpl };
  const assessed = { w: white.moves, b: black.moves, total: assessedReports.length };

  const phases = ['opening', 'middlegame', 'endgame'].map((phase) => {
    const phaseReports = moveReports.filter((report) => report.phase === phase);
    return {
      id: phase,
      label: PHASE_META[phase].label,
      note: PHASE_META[phase].note,
      w: summarizeMoves(phaseReports, 'w'),
      b: summarizeMoves(phaseReports, 'b')
    };
  });

  const candidates = moveReports
    .filter((report) => report.classification && report.classification !== 'best' && report.winLoss >= 5)
    .sort((a, b) => b.winLoss - a.winLoss);
  const criticalMoments = [];
  for (const report of candidates) {
    if (criticalMoments.length >= 5) break;
    criticalMoments.push({
      ply: report.ply,
      moveNumber: report.moveNumber,
      color: report.color,
      san: report.san,
      uci: report.uci,
      classification: report.classification,
      cpLoss: report.cpLoss,
      winLoss: report.winLoss,
      bestSan: report.bestSan,
      bestUci: report.bestUci,
      bestLineSan: report.bestLineSan,
      evalBefore: report.evalBefore,
      evalAfter: report.evalAfter,
      winBefore: report.winBefore,
      winAfter: report.winAfter,
      phase: report.phase,
      narrative: narrativeFor(report)
    });
  }

  const missedChances = moveReports
    .filter((report) => report.classification && report.classification !== 'best' && report.cpLoss >= 150 && report.bestSan)
    .map((report) => {
      const motifs = describeMotif(report.fenBefore, report.bestSan);
      return {
        ply: report.ply,
        moveNumber: report.moveNumber,
        color: report.color,
        san: report.san,
        classification: report.classification,
        cpLoss: report.cpLoss,
        winLoss: report.winLoss,
        bestSan: report.bestSan,
        bestUci: report.bestUci,
        bestLineSan: report.bestLineSan,
        motifs,
        evalBefore: report.evalBefore,
        evalAfter: report.evalAfter,
        narrative: `The engine found ${report.bestSan}${motifs.length ? ` (${motifs.join(', ')})` : ''} instead of ${report.san}.`
      };
    })
    .filter((chance) => chance.motifs.length || chance.cpLoss >= 250)
    .sort((a, b) => b.cpLoss - a.cpLoss)
    .slice(0, 5);

  const summary = {
    white,
    black,
    accuracy,
    counts,
    blunders,
    mistakes,
    inaccuracies,
    bestMoves,
    acpl,
    assessed,
    totalMoves: moves.length,
    assessedMoves: assessedReports.length,
    complete: Boolean(raw?.complete) && assessedReports.length === moves.length,
    errors: raw?.errors || []
  };

  const report = {
    accuracy,
    counts,
    blunders,
    mistakes,
    inaccuracies,
    bestMoves,
    acpl,
    assessed,
    assessedMoves: assessedReports.length,
    totalMoves: moves.length,
    complete: summary.complete,
    preset: raw?.config?.id || 'standard',
    depth: raw?.config?.depth || null,
    engine: raw?.engine || 'Stockfish',
    fallback: Boolean(raw?.fallback),
    assessedAt: new Date().toISOString(),
    method: METHOD_NOTE,
    summary,
    phases,
    graph,
    moveReports,
    criticalMoments,
    missedChances,
    opening,
    recommendations: [],
    playerColor,
    result: gameData?.result || '*',
    label: gameData?.label || 'Game',
    errors: raw?.errors || []
  };
  report.recommendations = buildRecommendations({
    summary,
    phases,
    opening,
    missedChances,
    playerColor
  });
  return report;
}

export function compactReport(report) {
  const total = (value) => (Number(value?.w) || 0) + (Number(value?.b) || 0);
  return {
    // Numeric fields are used by the statistics dashboard.
    accuracy: report.accuracy?.overall ?? null,
    accuracyByColor: report.accuracy,
    counts: report.counts,
    blunders: total(report.blunders),
    mistakes: total(report.mistakes),
    inaccuracies: total(report.inaccuracies),
    bestMoves: total(report.bestMoves),
    missedTactics: (report.missedChances || []).length,
    acpl: report.acpl,
    assessed: report.assessed,
    assessedMoves: report.assessedMoves,
    totalMoves: report.totalMoves,
    complete: report.complete,
    preset: report.preset,
    depth: report.depth,
    engine: report.engine,
    fallback: report.fallback,
    assessedAt: report.assessedAt,
    method: report.method,
    summary: report.summary,
    phases: report.phases,
    graph: report.graph,
    moves: report.moveReports.map((move) => ({
      ply: move.ply,
      moveNumber: move.moveNumber,
      color: move.color,
      san: move.san,
      uci: move.uci,
      classification: move.classification,
      cpLoss: move.cpLoss === null ? null : Math.round(move.cpLoss),
      winLoss: move.winLoss === null ? null : Math.round(move.winLoss * 10) / 10,
      accuracy: move.accuracy === null ? null : Math.round(move.accuracy * 10) / 10,
      bestSan: move.bestSan,
      bestUci: move.bestUci,
      phase: move.phase
    })),
    criticalMoments: report.criticalMoments,
    missedChances: report.missedChances,
    opening: report.opening,
    recommendations: report.recommendations,
    playerColor: report.playerColor,
    result: report.result,
    label: report.label,
    errorCount: report.errors?.length || 0
  };
}

/* ------------------------------------------------------------------ */
/* Single position                                                     */
/* ------------------------------------------------------------------ */

export function validateFen(fen) {
  const trimmed = String(fen || '').trim();
  if (!trimmed) throw new Error('Paste a FEN position first.');
  try {
    return new Chess(trimmed);
  } catch (error) {
    throw new Error(error?.message || 'Invalid FEN.');
  }
}

export async function analyseFenPosition(app, fen, preset = 'standard') {
  const chess = validateFen(fen);
  const config = PRESETS[preset] || PRESETS.standard;
  const terminal = terminalInfo(fen);
  if (terminal) {
    return {
      fen,
      terminal,
      scoreWhite: terminal.scoreWhite,
      mateWhite: terminal.mateWhite,
      bestMove: null,
      bestSan: null,
      lines: [],
      depth: 0,
      engine: engineLabel(app),
      turn: chess.turn(),
      legalMoves: chess.moves().length,
      inCheck: chess.inCheck(),
      material: materialBalance(chess)
    };
  }
  if (typeof app.ensureAnalysisEngine === 'function') await app.ensureAnalysisEngine();
  else await app.ensureEngine();
  if (!app.engine) throw new Error('The chess engine is not available.');
  const response = await app.engine.analyse(fen, {
    depth: config.depth,
    movetime: config.movetime,
    multiPV: 2
  });
  const lines = (response.lines || []).slice(0, 2).map((line, index) => ({
    multipv: index + 1,
    scoreWhite: line.scoreWhite,
    mateWhite: line.mateWhite,
    eval: formatScore(line.scoreWhite, line.mateWhite),
    sanLine: pvToSan(fen, line.pv || []),
    pv: line.pv || [],
    depth: line.depth || response.depth
  }));
  return {
    fen,
    terminal: null,
    scoreWhite: response.scoreWhite,
    mateWhite: response.mateWhite,
    bestMove: response.bestMove,
    bestSan: uciToSan(fen, response.bestMove),
    lines,
    depth: response.depth,
    engine: engineLabel(app),
    turn: chess.turn(),
    legalMoves: chess.moves().length,
    inCheck: chess.inCheck(),
    material: materialBalance(chess)
  };
}

function materialBalance(chess) {
  const values = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  let white = 0;
  let black = 0;
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece) continue;
      if (piece.color === 'w') white += values[piece.type];
      else black += values[piece.type];
    }
  }
  return { white, black, diff: white - black };
}

/* ------------------------------------------------------------------ */
/* Opening recognition (optional, tolerant of API shape)               */
/* ------------------------------------------------------------------ */

export async function recogniseOpening(sans, record = null) {
  const fallback = normalizeOpening(record?.opening);
  if (!sans?.length) return fallback;
  const line = sans.slice(0, 24);
  try {
    const module = await import('./openings.js');
    if (typeof module.loadOpenings === 'function') {
      try { await module.loadOpenings(); } catch { /* offline or missing database */ }
    }
    if (Array.isArray(module.OPENINGS) && module.OPENINGS.length) {
      const matches = module.OPENINGS.filter((entry) => {
        const moves = Array.isArray(entry.moves) ? entry.moves : Array.isArray(entry.san) ? entry.san : null;
        if (!moves || moves.length < line.length) return false;
        return line.every((move, index) => moves[index] === move);
      });
      if (matches.length) {
        const exact = matches.filter((entry) => entry.moves?.length === line.length || entry.san?.length === line.length);
        const pool = exact.length ? exact : matches;
        const complexity = (value) => (String(value || '').match(/[:,]/g) || []).length;
        pool.sort((a, b) => complexity(a.name) - complexity(b.name)
          || (a.moves?.length || a.san?.length || 0) - (b.moves?.length || b.san?.length || 0)
          || String(a.name || '').length - String(b.name || '').length);
        return normalizeOpening({
          ...pool[0],
          plies: pool[0].moves?.length || pool[0].san?.length || line.length,
          source: 'Lichess chess-openings (CC0)'
        });
      }
    }
    for (const name of ['findOpeningByMoves', 'findOpeningByLine', 'matchOpening', 'openingForMoves']) {
      if (typeof module[name] === 'function') {
        const result = module[name](line);
        if (result?.opening) {
          return normalizeOpening({ ...result.opening, plies: result.opening.moves?.length, source: 'Lichess chess-openings (CC0)' });
        }
        const normalized = normalizeOpening(result);
        if (normalized) return normalized;
      }
    }
  } catch {
    // The opening database is optional for analysis.
  }
  return fallback;
}

function normalizeOpening(value) {
  if (!value) return null;
  if (typeof value === 'string') return { name: value, eco: '', variation: '', plies: null, source: 'Saved game' };
  const name = value.name || value.opening || value.family || value.title;
  if (!name) return null;
  return {
    name,
    eco: value.eco || value.ECO || '',
    variation: value.variation || '',
    plies: value.plies || value.moveCount || null,
    source: value.source || 'Opening database'
  };
}

export function saveAnalysis(app, gameId, report) {
  if (!gameId) return false;
  const game = app.state.games.find((item) => item.id === gameId);
  if (!game) return false;
  const firstAnalysis = !game.analysis;
  game.analysis = compactReport(report);
  if (report.opening && !game.opening) game.opening = report.opening;
  if (firstAnalysis) {
    app.touchActivity?.('analysis');
    app.syncProgression?.();
    app.events?.emit?.('game:analysed', { game });
  }
  app.save({ immediate: true });
  return true;
}
