// Statistics engine for GAMBIT Chess Academy.
//
// UI-independent: reads the persisted app state, writes finished game records and
// derives every number from real data. No placeholder ratings or fake percentages.
//
// Game record shape written by the Play view:
// {
//   id, date (ISO), mode: 'ai' | 'local',
//   levelId, levelName, playerColor: 'w' | 'b',
//   result: 'win' | 'loss' | 'draw',
//   reason, pgn, movesSan: [san...], moveTimes: [ms...],
//   durationMs, accuracy: number | null,
//   opening: { name, eco } | null,
//   analysis: { accuracy, blunders, mistakes, inaccuracies, complete } | null
// }
import { LEVELS } from './engine.js';
import { ACHIEVEMENTS, evaluateAchievements } from './achievements.js';
import { recordDailyActivity } from './storage.js';
import { avg, clamp, sum } from './utils.js';

export { evaluateAchievements };

const DAY = 86400000;
const MIN_RATED_GAMES = 3;
const RATED_WINDOW = 30;
const MAX_TREND_POINTS = 40;

/* ------------------------------------------------------------------ */
/* Normalisation helpers (tolerant of older or partial records)        */
/* ------------------------------------------------------------------ */

const asArray = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);
const number = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const toDate = (value) => {
  const date = value ? new Date(value) : new Date(0);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
};
const round = (value, step = 1) => (Number.isFinite(value) ? Math.round(value / step) * step : null);

export function resultOf(game) {
  if (!game || typeof game !== 'object') return null;
  const raw = game.result ?? game.playerResult ?? game.outcome;
  if (typeof raw === 'string') {
    const value = raw.trim().toLowerCase();
    if (['win', 'won', 'w', '1'].includes(value)) return 'win';
    if (['loss', 'lost', 'l', '0'].includes(value)) return 'loss';
    if (['draw', 'drawn', 'd', '1/2', '0.5', '½'].includes(value)) return 'draw';
    if (value === '1-0') return game.playerColor === 'b' ? 'loss' : 'win';
    if (value === '0-1') return game.playerColor === 'b' ? 'win' : 'loss';
    if (value === '1/2-1/2' || value === '½-½') return 'draw';
  }
  return null;
}

export function levelOf(game) {
  if (!game) return null;
  const byId = LEVELS.find((level) => level.id === game.levelId);
  if (byId) return byId;
  const name = typeof game.levelName === 'string' ? game.levelName.trim().toLowerCase() : '';
  if (name) {
    const byName = LEVELS.find((level) => level.name.toLowerCase() === name);
    if (byName) return byName;
    const loose = LEVELS.find((level) => name.includes(level.name.toLowerCase()) || level.name.toLowerCase().includes(name));
    if (loose) return loose;
  }
  const elo = number(game.opponentElo ?? game.elo ?? game.levelElo, NaN);
  if (Number.isFinite(elo)) {
    return { id: game.levelId || `custom-${elo}`, name: game.levelName || 'Custom level', elo: Math.round(elo) };
  }
  return null;
}

export function movesOf(game) {
  if (!game) return 0;
  if (Array.isArray(game.movesSan)) return game.movesSan.length;
  if (Array.isArray(game.moves)) return game.moves.length;
  return Math.max(0, Math.round(number(game.moves ?? game.plyCount ?? game.plies)));
}

function playerColorOf(game) {
  return game?.playerColor === 'b' ? 'b' : 'w';
}

// Accuracy is a per-player metric. Prefer the analysed accuracy for the side the
// user played, never the average of both sides.
function accuracyOf(game) {
  if (!game) return null;
  const color = playerColorOf(game);
  const byColor = game.analysis?.accuracyByColor;
  const forPlayer = byColor && typeof byColor === 'object' ? byColor[color] : undefined;
  if (typeof forPlayer === 'number' && Number.isFinite(forPlayer)) return clamp(forPlayer, 0, 100);
  const fromAnalysis = game.analysis?.accuracy;
  if (typeof fromAnalysis === 'number' && Number.isFinite(fromAnalysis)) return clamp(fromAnalysis, 0, 100);
  const direct = game.accuracy;
  if (typeof direct === 'number' && Number.isFinite(direct)) return clamp(direct, 0, 100);
  return null;
}

// Counts in a saved report are split by colour under `counts`; older records
// only have a total. Never attribute both sides' mistakes to the user.
function playerAnalysisCount(game, key) {
  if (!game) return 0;
  const color = playerColorOf(game);
  const counts = game.analysis?.counts?.[color];
  if (counts && Number.isFinite(Number(counts[key]))) return Math.max(0, Number(counts[key]));
  const legacy = game.analysis?.[`${key}s`] ?? game.analysis?.[key];
  return Math.max(0, number(legacy));
}

function playerMissedChances(game) {
  if (!game) return 0;
  const color = playerColorOf(game);
  const moments = game.analysis?.missedChances;
  if (Array.isArray(moments)) return moments.filter((moment) => moment?.color === color).length;
  return Math.max(0, number(game.analysis?.missedTactics));
}

function isAnalysed(game) {
  return Boolean(game) && (accuracyOf(game) !== null || game.analysis?.complete === true);
}

function openingOf(game) {
  const raw = game?.opening;
  if (!raw) return null;
  if (typeof raw === 'string') {
    const name = raw.trim();
    return name ? { name, eco: '' } : null;
  }
  if (typeof raw === 'object') {
    const name = String(raw.name || raw.title || raw.family || raw.variation || '').trim();
    if (!name) return null;
    return { name, eco: String(raw.eco || '').trim() };
  }
  return null;
}

function scoreOf(result) {
  if (result === 'win') return 1;
  if (result === 'draw') return 0.5;
  if (result === 'loss') return 0;
  return null;
}

/** Training buckets are written by several training modules. Read them generously. */
export function summariseBucket(bucket) {
  if (!bucket || typeof bucket !== 'object') return { attempts: 0, solved: 0, accuracy: null };
  let attempts = Math.max(0, Math.round(number(bucket.attempts)));
  let solved = Math.max(0, Math.round(number(bucket.solved)));
  const byId = bucket.byId && typeof bucket.byId === 'object' ? bucket.byId : {};

  // Opening practice stores move-level totals (correct / total). Prefer those:
  // they describe recall accuracy, not just completed sessions.
  const moveTotal = Math.max(0, Math.round(number(bucket.total)));
  const moveCorrect = Math.max(0, Math.round(number(bucket.correct)));
  if (moveTotal > 0) {
    return {
      attempts: moveTotal,
      solved: Math.min(moveCorrect, moveTotal),
      accuracy: clamp((moveCorrect / moveTotal) * 100, 0, 100),
      sessions: attempts,
      completed: solved
    };
  }

  if (attempts === 0) {
    for (const entry of Object.values(byId)) {
      if (typeof entry === 'number') {
        attempts += 1;
        solved += entry > 0 ? 1 : 0;
      } else if (entry && typeof entry === 'object') {
        attempts += Math.max(1, Math.round(number(entry.attempts, 1)));
        solved += Math.round(number(entry.solved ?? (entry.correct ? 1 : 0)));
      } else if (entry === true) {
        attempts += 1;
        solved += 1;
      }
    }
  }
  solved = Math.min(solved, attempts);
  return {
    attempts,
    solved,
    accuracy: attempts > 0 ? clamp((solved / attempts) * 100, 0, 100) : null
  };
}

/* ------------------------------------------------------------------ */
/* Public selectors                                                    */
/* ------------------------------------------------------------------ */

export function listGames(app) {
  return asArray(app?.state?.games);
}

export function getPuzzleStats(app) {
  const bucket = summariseBucket(app?.state?.training?.tactics);
  const distinct = Object.keys(app?.state?.training?.tactics?.byId || {}).length;
  return { ...bucket, distinct };
}

export function getOpeningStats(app) {
  const groups = new Map();
  let gamesWithOpening = 0;
  let points = 0;
  let wins = 0;
  let draws = 0;
  let losses = 0;

  for (const game of listGames(app)) {
    const result = resultOf(game);
    const opening = openingOf(game);
    if (!result || !opening) continue;
    gamesWithOpening += 1;
    points += scoreOf(result);
    if (result === 'win') wins += 1;
    else if (result === 'draw') draws += 1;
    else losses += 1;

    const key = opening.name.toLowerCase();
    if (!groups.has(key)) {
      groups.set(key, { name: opening.name, eco: opening.eco, games: 0, wins: 0, draws: 0, losses: 0, points: 0 });
    }
    const group = groups.get(key);
    group.games += 1;
    group.points += scoreOf(result);
    if (opening.eco && !group.eco) group.eco = opening.eco;
    if (result === 'win') group.wins += 1;
    else if (result === 'draw') group.draws += 1;
    else group.losses += 1;
  }

  const openings = [...groups.values()]
    .map((group) => ({
      ...group,
      scorePct: group.games ? (group.points / group.games) * 100 : null,
      winRate: group.games ? (group.wins / group.games) * 100 : null
    }))
    .sort((a, b) => b.games - a.games || b.scorePct - a.scorePct);

  return {
    games: gamesWithOpening,
    wins,
    draws,
    losses,
    points,
    scorePct: gamesWithOpening ? (points / gamesWithOpening) * 100 : null,
    winRate: gamesWithOpening ? (wins / gamesWithOpening) * 100 : null,
    openings
  };
}

export function getRecentForm(app, limit = 10) {
  return listGames(app)
    .filter((game) => resultOf(game))
    .sort((a, b) => toDate(b.date).getTime() - toDate(a.date).getTime())
    .slice(0, limit)
    .map((game) => {
      const level = levelOf(game);
      return {
        id: game.id,
        date: game.date,
        result: resultOf(game),
        mode: game.mode || (level ? 'ai' : 'local'),
        levelName: level?.name || game.levelName || (game.mode === 'local' ? 'Local game' : 'Unknown opponent'),
        levelElo: level?.elo ?? null,
        opening: openingOf(game)?.name || '',
        moves: movesOf(game),
        accuracy: accuracyOf(game),
        analysed: isAnalysed(game)
      };
    });
}

/* ------------------------------------------------------------------ */
/* Estimated strength (clearly an estimate, never an official rating)   */
/* ------------------------------------------------------------------ */

const ESTIMATE_METHOD =
  'Calculated from your results against AI levels: weighted performance over your recent AI games, then shrunk towards the average opponent level to account for a small sample. AI levels are approximate targets. This is a training estimate, not an official rating.';

function ratedGames(app) {
  return listGames(app)
    .filter((game) => game?.mode !== 'local')
    .filter((game) => resultOf(game) && levelOf(game))
    .sort((a, b) => toDate(a.date).getTime() - toDate(b.date).getTime());
}

function estimateFromSlice(games) {
  const slice = games.slice(-RATED_WINDOW);
  if (slice.length < MIN_RATED_GAMES) return null;

  let weightSum = 0;
  let scoreSum = 0;
  let opponentSum = 0;

  slice.forEach((game, index) => {
    const result = resultOf(game);
    const level = levelOf(game);
    if (!result || !level) return;
    // Recent games count a little more, but every game still matters.
    const weight = Math.pow(0.94, slice.length - 1 - index);
    weightSum += weight;
    scoreSum += scoreOf(result) * weight;
    opponentSum += level.elo * weight;
  });

  if (weightSum <= 0) return null;
  const score = scoreSum / weightSum;
  const opponents = opponentSum / weightSum;
  const bounded = clamp(score, 0.05, 0.95);
  const performance = opponents + 400 * Math.log10(bounded / (1 - bounded));
  // Shrink towards the level actually played. More games -> more trust.
  const trust = slice.length / (slice.length + 6);
  const value = opponents + (performance - opponents) * trust;

  const confidence = slice.length >= 20 ? 'High' : slice.length >= 8 ? 'Medium' : 'Low';
  return {
    value: round(value, 10),
    rawValue: value,
    sample: slice.length,
    opponents: round(opponents, 5),
    scorePct: score * 100,
    confidence,
    confidenceKey: confidence.toLowerCase()
  };
}

function buildTrend(games) {
  if (games.length < MIN_RATED_GAMES) return [];
  const points = [];
  for (let index = MIN_RATED_GAMES - 1; index < games.length; index += 1) {
    const estimate = estimateFromSlice(games.slice(0, index + 1));
    if (!estimate) continue;
    points.push({
      date: games[index].date || new Date().toISOString(),
      value: estimate.value,
      sample: estimate.sample
    });
  }
  if (points.length <= MAX_TREND_POINTS) return points;
  const step = points.length / MAX_TREND_POINTS;
  return Array.from({ length: MAX_TREND_POINTS }, (_, index) => points[Math.min(points.length - 1, Math.round(index * step))]);
}

export function getStrengthEstimate(app) {
  const games = ratedGames(app);
  const current = estimateFromSlice(games);
  if (!current) {
    return {
      value: null,
      sample: games.length,
      required: MIN_RATED_GAMES,
      confidence: 'Not enough data',
      confidenceKey: 'none',
      method: ESTIMATE_METHOD,
      trend: [],
      delta: null,
      since: null
    };
  }

  const trend = buildTrend(games);
  const latestPoint = trend[trend.length - 1];
  let reference = null;
  if (trend.length > 1) {
    const prior = trend.slice(0, -1);
    const latestTime = toDate(latestPoint.date).getTime();
    const recent = prior.filter((point) => latestTime - toDate(point.date).getTime() <= 30 * DAY);
    reference = recent[0] || prior[0];
  }
  const delta = reference && latestPoint && latestPoint.value !== reference.value
    ? Math.round(latestPoint.value - reference.value)
    : null;

  return {
    ...current,
    required: MIN_RATED_GAMES,
    method: ESTIMATE_METHOD,
    trend,
    delta,
    since: reference?.date || null,
    latestPoint
  };
}

/* ------------------------------------------------------------------ */
/* Time helpers                                                        */
/* ------------------------------------------------------------------ */

function timeStats(games) {
  let moveTimes = [];
  let gamesWithTimes = 0;
  let totalDurationMs = 0;
  let gamesWithDuration = 0;

  for (const game of games) {
    const duration = number(game.durationMs);
    if (duration > 0) {
      totalDurationMs += duration;
      gamesWithDuration += 1;
    }
    const times = asArray(game.moveTimes).map((value) => number(value)).filter((value) => value > 0);
    if (!times.length) continue;
    gamesWithTimes += 1;
    const plies = movesOf(game);
    const color = game.playerColor === 'b' ? 'b' : 'w';
    let playerTimes = times;
    // If one time exists per ply, keep only the human player's plies.
    if (plies > 0 && times.length === plies) {
      playerTimes = times.filter((_, index) => (color === 'w' ? index % 2 === 0 : index % 2 === 1));
    }
    moveTimes = moveTimes.concat(playerTimes);
  }

  return {
    avgMoveMs: moveTimes.length ? avg(moveTimes) : null,
    sampleMoves: moveTimes.length,
    gamesWithTimes,
    totalDurationMs,
    avgGameMs: gamesWithDuration ? totalDurationMs / gamesWithDuration : null,
    gamesWithDuration
  };
}

/* ------------------------------------------------------------------ */
/* Main aggregate                                                      */
/* ------------------------------------------------------------------ */

export function computeStats(app) {
  const state = app?.state || {};
  const games = listGames(app).slice().sort((a, b) => toDate(b.date).getTime() - toDate(a.date).getTime());

  const resultGames = games.filter((game) => resultOf(game));
  const wins = resultGames.filter((game) => resultOf(game) === 'win').length;
  const losses = resultGames.filter((game) => resultOf(game) === 'loss').length;
  const draws = resultGames.filter((game) => resultOf(game) === 'draw').length;
  const total = resultGames.length;
  const points = wins + draws * 0.5;

  const byLevelMap = new Map();
  for (const game of games) {
    const result = resultOf(game);
    const level = levelOf(game);
    if (!result || !level || game.mode === 'local') continue;
    const key = level.id;
    if (!byLevelMap.has(key)) {
      byLevelMap.set(key, {
        id: level.id,
        name: level.name,
        elo: level.elo,
        games: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        points: 0,
        accuracySum: 0,
        accuracyGames: 0
      });
    }
    const row = byLevelMap.get(key);
    row.games += 1;
    row.points += scoreOf(result);
    if (result === 'win') row.wins += 1;
    else if (result === 'draw') row.draws += 1;
    else row.losses += 1;
    const accuracy = accuracyOf(game);
    if (accuracy !== null) {
      row.accuracySum += accuracy;
      row.accuracyGames += 1;
    }
  }
  const byLevel = [...byLevelMap.values()]
    .map((row) => ({
      ...row,
      scorePct: row.games ? (row.points / row.games) * 100 : null,
      winRate: row.games ? (row.wins / row.games) * 100 : null,
      avgAccuracy: row.accuracyGames ? row.accuracySum / row.accuracyGames : null
    }))
    .sort((a, b) => a.elo - b.elo);

  const analysedGames = games.filter(isAnalysed);
  const accuracyValues = analysedGames.map(accuracyOf).filter((value) => value !== null);
  const analysisTotals = analysedGames.reduce((acc, game) => {
    acc.blunders += playerAnalysisCount(game, 'blunder');
    acc.mistakes += playerAnalysisCount(game, 'mistake');
    acc.inaccuracies += playerAnalysisCount(game, 'inaccuracy');
    acc.missedTactics += playerMissedChances(game);
    return acc;
  }, { blunders: 0, mistakes: 0, inaccuracies: 0, missedTactics: 0 });

  const commonMistakes = [
    { key: 'blunders', label: 'Blunders', count: analysisTotals.blunders, tone: 'danger' },
    { key: 'mistakes', label: 'Mistakes', count: analysisTotals.mistakes, tone: 'warn' },
    { key: 'inaccuracies', label: 'Inaccuracies', count: analysisTotals.inaccuracies, tone: 'gold' },
    { key: 'missedTactics', label: 'Missed tactics', count: analysisTotals.missedTactics, tone: 'info' }
  ].filter((item) => item.count > 0);

  let bestAccuracy = null;
  for (const game of analysedGames) {
    const accuracy = accuracyOf(game);
    if (accuracy === null) continue;
    if (!bestAccuracy || accuracy > bestAccuracy.accuracy) {
      bestAccuracy = {
        accuracy,
        gameId: game.id,
        date: game.date,
        levelName: levelOf(game)?.name || game.levelName || 'Practice',
        moves: movesOf(game)
      };
    }
  }

  const training = {
    openings: summariseBucket(state.training?.openings),
    tactics: summariseBucket(state.training?.tactics),
    endgames: summariseBucket(state.training?.endgames),
    calculation: summariseBucket(state.training?.calculation),
    blunders: summariseBucket(state.training?.blunders)
  };
  const trainingBuckets = ['openings', 'tactics', 'endgames', 'calculation', 'blunders'].map((key) => training[key]);
  training.totalAttempts = sum(trainingBuckets, (bucket) => bucket.attempts);
  training.totalSolved = sum(trainingBuckets, (bucket) => bucket.solved);
  training.accuracy = training.totalAttempts ? (training.totalSolved / training.totalAttempts) * 100 : null;
  training.modesUsed = ['tactics', 'endgames', 'calculation', 'blunders', 'openings']
    .filter((key) => training[key].attempts > 0).length;

  const openingStats = getOpeningStats(app);
  const time = timeStats(games);
  const estimate = getStrengthEstimate(app);
  const recentForm = getRecentForm(app, 10);

  const areas = [];
  const addArea = (key, label, score, evidence, detail) => {
    if (score === null || !Number.isFinite(score)) return;
    areas.push({ key, label, score, evidence, detail });
  };
  if (training.tactics.attempts >= 5) addArea('tactics', 'Tactics', training.tactics.accuracy, 'drill accuracy', `${training.tactics.attempts} puzzles`);
  if (training.endgames.attempts >= 3) addArea('endgames', 'Endgames', training.endgames.accuracy, 'drill accuracy', `${training.endgames.attempts} drills`);
  if (training.calculation.attempts >= 3) addArea('calculation', 'Calculation', training.calculation.accuracy, 'drill accuracy', `${training.calculation.attempts} drills`);
  if (training.blunders.attempts >= 3) addArea('blunders', 'Blunder prevention', training.blunders.accuracy, 'drill accuracy', `${training.blunders.attempts} drills`);
  if (training.openings.attempts >= 5) addArea('openings', 'Opening practice', training.openings.accuracy, 'recall accuracy', `${training.openings.attempts} moves`);
  if (accuracyValues.length >= 2) addArea('game', 'Game accuracy', avg(accuracyValues), 'analysed games', `${accuracyValues.length} games`);
  areas.sort((a, b) => b.score - a.score);
  const strongest = areas[0] || null;
  const weakest = areas.length >= 2 ? areas[areas.length - 1] : null;

  const colourSplit = {
    white: { games: 0, wins: 0, draws: 0, losses: 0 },
    black: { games: 0, wins: 0, draws: 0, losses: 0 }
  };
  for (const game of resultGames) {
    const colour = game.playerColor === 'b' ? 'black' : 'white';
    const result = resultOf(game);
    colourSplit[colour].games += 1;
    if (result === 'win') colourSplit[colour].wins += 1;
    else if (result === 'draw') colourSplit[colour].draws += 1;
    else colourSplit[colour].losses += 1;
  }

  let bestWin = null;
  for (const game of resultGames) {
    if (resultOf(game) !== 'win') continue;
    const level = levelOf(game);
    if (!level) continue;
    if (!bestWin || level.elo > bestWin.elo) {
      bestWin = { elo: level.elo, levelName: level.name, gameId: game.id, date: game.date };
    }
  }

  const lastPlayed = games.find((game) => toDate(game.date).getTime() > 0)?.date || null;
  const checkmateWins = resultGames.filter((game) => {
    const reason = String(game.reason || game.endReason || '').toLowerCase();
    return resultOf(game) === 'win' && reason.includes('mate');
  }).length;

  return {
    generatedAt: new Date().toISOString(),
    games: {
      total,
      wins,
      losses,
      draws,
      points,
      winRate: total ? (wins / total) * 100 : null,
      scorePct: total ? (points / total) * 100 : null,
      decisive: wins + losses,
      ai: games.filter((game) => (game.mode || 'ai') === 'ai' && resultOf(game)).length,
      local: games.filter((game) => game.mode === 'local' && resultOf(game)).length,
      analysed: analysedGames.length,
      avgLength: total ? avg(resultGames, movesOf) : null,
      totalMoves: sum(resultGames, movesOf),
      lastPlayed,
      checkmateWins
    },
    colourSplit,
    byLevel,
    recentForm,
    openings: openingStats,
    training,
    puzzles: getPuzzleStats(app),
    analysis: {
      games: analysedGames.length,
      avgAccuracy: accuracyValues.length ? avg(accuracyValues) : null,
      totalAccuracy: accuracyValues.length ? sum(accuracyValues) : 0,
      accuracySamples: accuracyValues.length,
      ...analysisTotals,
      commonMistakes,
      bestAccuracy
    },
    time: {
      ...time,
      totalMinutes: Math.round(time.totalDurationMs / 60000) || number(state.stats?.totals?.minutes)
    },
    estimate,
    areas: { strongest, weakest, all: areas },
    achievements: {
      unlocked: Object.keys(state.achievements || {}).length,
      total: ACHIEVEMENTS.length
    },
    streak: {
      current: Math.max(0, number(state.stats?.streak?.current)),
      best: Math.max(0, number(state.stats?.streak?.best)),
      lastDay: state.stats?.streak?.lastDay || null
    },
    totals: {
      moves: Math.max(number(state.stats?.totals?.moves), sum(resultGames, movesOf)),
      minutes: Math.max(number(state.stats?.totals?.minutes), Math.round(time.totalDurationMs / 60000))
    },
    bestWin
  };
}

/* ------------------------------------------------------------------ */
/* Recording games                                                     */
/* ------------------------------------------------------------------ */

export function recordGame(app, record) {
  if (!app?.state || !record || typeof record !== 'object') {
    return { newAchievements: [], estimate: null, game: null };
  }
  const state = app.state;
  if (!Array.isArray(state.games)) state.games = [];

  const now = new Date().toISOString();
  const clean = {
    ...record,
    id: record.id || `game_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    date: record.date || now,
    movesSan: Array.isArray(record.movesSan)
      ? record.movesSan.slice()
      : Array.isArray(record.moves) ? record.moves.slice() : [],
    moveTimes: Array.isArray(record.moveTimes) ? record.moveTimes.map((value) => number(value)).filter((value) => value >= 0) : [],
    durationMs: Math.max(0, number(record.durationMs)),
    playerColor: record.playerColor === 'b' ? 'b' : 'w',
    mode: record.mode === 'local' ? 'local' : 'ai',
    result: resultOf(record)
  };

  const existing = state.games.findIndex((game) => game?.id === clean.id);
  if (existing >= 0) state.games[existing] = { ...state.games[existing], ...clean };
  else state.games.unshift(clean);
  state.games = state.games.slice(0, 250);
  state.lastGameId = clean.id;

  if (!state.stats || typeof state.stats !== 'object') state.stats = {};
  if (!state.stats.totals || typeof state.stats.totals !== 'object') {
    state.stats.totals = { moves: 0, minutes: 0, puzzles: 0, drills: 0 };
  }
  if (!state.stats.streak || typeof state.stats.streak !== 'object') {
    state.stats.streak = { current: 0, best: 0, lastDay: null };
  }
  if (!state.training || typeof state.training !== 'object') state.training = {};
  state.stats.totals.moves = sum(state.games, movesOf);
  state.stats.totals.minutes = Math.round(sum(state.games, (game) => number(game.durationMs)) / 60000);

  recordDailyActivity(state, 'game');
  if (clean.result === 'win') recordDailyActivity(state, 'win');

  const estimate = getStrengthEstimate(app);
  if (estimate.value !== null) {
    if (!Array.isArray(state.strengthHistory)) state.strengthHistory = [];
    if (!state.strengthHistory.some((entry) => entry?.gameId === clean.id)) {
      state.strengthHistory.push({
        date: clean.date,
        value: estimate.value,
        sample: estimate.sample,
        confidence: estimate.confidence,
        gameId: clean.id
      });
      if (state.strengthHistory.length > 250) state.strengthHistory = state.strengthHistory.slice(-250);
    }
  }

  const newAchievements = evaluateAchievements(app);
  app.save?.({ immediate: true });
  app.syncProgression?.();
  app.events?.emit?.('game:recorded', { game: clean, estimate });
  return { newAchievements, estimate, game: clean };
}

/** Patch a stored game (e.g. after adding engine analysis). */
export function updateGame(app, gameId, patch) {
  if (!app?.state || !Array.isArray(app.state.games) || !patch) return null;
  const index = app.state.games.findIndex((game) => game?.id === gameId);
  if (index < 0) return null;
  app.state.games[index] = { ...app.state.games[index], ...patch, id: gameId };
  const updated = app.state.games[index];
  if (updated.analysis?.complete) evaluateAchievements(app);
  app.save?.({ immediate: true });
  app.syncProgression?.();
  app.events?.emit?.('game:updated', { game: updated });
  return updated;
}
