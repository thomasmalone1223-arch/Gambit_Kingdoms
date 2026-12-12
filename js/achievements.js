// Achievements and training milestones. Every check reads real saved progress only.
import { LEVELS } from './engine.js';
import { clamp } from './utils.js';
import { getProgression } from './progression.js';
import { journeySummary, REGIONS, entryFor } from './journey.js';

const gamesOf = (app) => (Array.isArray(app?.state?.games) ? app.state.games.filter(Boolean) : []);

function resultOf(game) {
  const raw = game?.result ?? game?.playerResult ?? game?.outcome;
  if (typeof raw !== 'string') return null;
  const value = raw.trim().toLowerCase();
  if (['win', 'won', 'w', '1'].includes(value)) return 'win';
  if (['loss', 'lost', 'l', '0'].includes(value)) return 'loss';
  if (['draw', 'drawn', 'd', '1/2', '0.5', '½'].includes(value)) return 'draw';
  if (value === '1-0') return game.playerColor === 'b' ? 'loss' : 'win';
  if (value === '0-1') return game.playerColor === 'b' ? 'win' : 'loss';
  if (value === '1/2-1/2' || value === '½-½') return 'draw';
  return null;
}

function levelOf(game) {
  if (!game) return null;
  const byId = LEVELS.find((level) => level.id === game.levelId);
  if (byId) return byId;
  const name = typeof game.levelName === 'string' ? game.levelName.trim().toLowerCase() : '';
  if (name) {
    const byName = LEVELS.find((level) => level.name.toLowerCase() === name);
    if (byName) return byName;
  }
  const elo = Number(game.opponentElo ?? game.elo ?? game.levelElo);
  return Number.isFinite(elo) ? { name: game.levelName || 'Custom level', elo } : null;
}

function movesOf(game) {
  if (!game) return 0;
  if (Array.isArray(game.movesSan)) return game.movesSan.length;
  if (Array.isArray(game.moves)) return game.moves.length;
  const n = Number(game.moves ?? game.plyCount);
  return Number.isFinite(n) ? n : 0;
}

function accuracyOf(game) {
  const color = game?.playerColor === 'b' ? 'b' : 'w';
  const byColor = game?.analysis?.accuracyByColor;
  const forPlayer = byColor && typeof byColor === 'object' ? byColor[color] : undefined;
  if (typeof forPlayer === 'number' && Number.isFinite(forPlayer)) return clamp(forPlayer, 0, 100);
  const fromAnalysis = game?.analysis?.accuracy;
  if (typeof fromAnalysis === 'number' && Number.isFinite(fromAnalysis)) return clamp(fromAnalysis, 0, 100);
  const direct = game?.accuracy;
  if (typeof direct === 'number' && Number.isFinite(direct)) return clamp(direct, 0, 100);
  return null;
}

function blundersOf(game) {
  const color = game?.playerColor === 'b' ? 'b' : 'w';
  const counts = game?.analysis?.counts?.[color];
  if (counts && Number.isFinite(Number(counts.blunder))) return Math.max(0, Number(counts.blunder));
  const fallback = Number(game?.analysis?.blunders);
  return Number.isFinite(fallback) ? Math.max(0, fallback) : null;
}

function analysedGames(app) {
  return gamesOf(app).filter((game) => accuracyOf(game) !== null || game.analysis?.complete === true);
}

function bucketOf(app, key) {
  const bucket = app?.state?.training?.[key];
  if (!bucket || typeof bucket !== 'object') return { attempts: 0, solved: 0, accuracy: null };
  let attempts = Math.max(0, Math.round(Number(bucket.attempts) || 0));
  let solved = Math.max(0, Math.round(Number(bucket.solved) || 0));

  // Opening practice tracks move-level results. Use those for recall achievements.
  const moveTotal = Math.max(0, Math.round(Number(bucket.total) || 0));
  const moveCorrect = Math.max(0, Math.round(Number(bucket.correct) || 0));
  if (moveTotal > 0) {
    attempts = moveTotal;
    solved = Math.min(moveCorrect, moveTotal);
    return { attempts, solved, accuracy: attempts ? (solved / attempts) * 100 : null };
  }

  if (attempts === 0 && bucket.byId && typeof bucket.byId === 'object') {
    for (const entry of Object.values(bucket.byId)) {
      if (typeof entry === 'number') {
        attempts += 1;
        solved += entry > 0 ? 1 : 0;
      } else if (entry && typeof entry === 'object') {
        attempts += Math.max(1, Math.round(Number(entry.attempts) || 1));
        solved += Math.round(Number(entry.solved) || (entry.correct ? 1 : 0));
      } else if (entry === true) {
        attempts += 1;
        solved += 1;
      }
    }
  }
  solved = Math.min(solved, attempts);
  return { attempts, solved, accuracy: attempts ? (solved / attempts) * 100 : null };
}

function readLessons(app) {
  const read = app?.state?.study?.read;
  if (Array.isArray(read)) return read.length;
  if (read && typeof read === 'object') return Object.values(read).filter(Boolean).length;
  return 0;
}

function gamesWithResult(app) {
  return gamesOf(app).filter((game) => resultOf(game));
}

const achievement = (definition) => definition;

export const ACHIEVEMENTS = [
  achievement({
    id: 'first-game',
    title: 'First game',
    description: 'Complete your first game in the academy.',
    category: 'Games',
    icon: 'swords',
    metric: (app) => ({ current: gamesWithResult(app).length, target: 1, label: 'Completed games' })
  }),
  achievement({
    id: 'first-win',
    title: 'First win',
    description: 'Win your first game in any way.',
    category: 'Games',
    icon: 'trophy',
    metric: (app) => ({
      current: gamesWithResult(app).filter((game) => resultOf(game) === 'win').length,
      target: 1,
      label: 'Wins'
    })
  }),
  achievement({
    id: 'ten-games',
    title: 'Match practice',
    description: 'Complete 10 games.',
    category: 'Games',
    icon: 'layers',
    metric: (app) => ({ current: gamesWithResult(app).length, target: 10, label: 'Completed games' })
  }),
  achievement({
    id: 'thirty-games',
    title: 'Tournament habit',
    description: 'Complete 30 games.',
    category: 'Games',
    icon: 'calendar',
    metric: (app) => ({ current: gamesWithResult(app).length, target: 30, label: 'Completed games' })
  }),
  achievement({
    id: 'checkmate-artist',
    title: 'Checkmate artist',
    description: 'Win three games by checkmate.',
    category: 'Games',
    icon: 'award',
    metric: (app) => ({
      current: gamesWithResult(app).filter((game) => {
        if (resultOf(game) !== 'win') return false;
        return String(game.reason || game.endReason || '').toLowerCase().includes('mate');
      }).length,
      target: 3,
      label: 'Checkmate wins'
    })
  }),
  achievement({
    id: 'giant-slayer',
    title: 'Giant slayer',
    description: 'Beat an opponent with an estimated target of 1400 or higher.',
    category: 'Games',
    icon: 'shield',
    metric: (app) => ({
      current: gamesWithResult(app).filter((game) => resultOf(game) === 'win' && (levelOf(game)?.elo || 0) >= 1400).length,
      target: 1,
      label: 'Wins vs 1400+ targets'
    })
  }),
  achievement({
    id: 'master-slayer',
    title: 'Master slayer',
    description: 'Beat an opponent with an estimated target of 2000 or higher.',
    category: 'Games',
    icon: 'target',
    metric: (app) => ({
      current: gamesWithResult(app).filter((game) => resultOf(game) === 'win' && (levelOf(game)?.elo || 0) >= 2000).length,
      target: 1,
      label: 'Wins vs 2000+ targets'
    })
  }),
  achievement({
    id: 'marathon',
    title: 'Long game',
    description: 'Finish a game with at least 40 moves (80 plies).',
    category: 'Games',
    icon: 'clock',
    metric: (app) => ({
      current: Math.max(0, ...gamesOf(app).map(movesOf)),
      target: 80,
      label: 'Longest game (plies)'
    })
  }),
  achievement({
    id: 'local-duel',
    title: 'Two minds',
    description: 'Finish a two-player game on one device.',
    category: 'Games',
    icon: 'users',
    metric: (app) => ({
      current: gamesWithResult(app).filter((game) => game.mode === 'local').length,
      target: 1,
      label: 'Local games'
    })
  }),
  achievement({
    id: 'first-tactic',
    title: 'Sharp eyes',
    description: 'Solve your first tactical puzzle.',
    category: 'Tactics',
    icon: 'crosshair',
    metric: (app) => ({ current: bucketOf(app, 'tactics').solved, target: 1, label: 'Tactics solved' })
  }),
  achievement({
    id: 'tactics-ten',
    title: 'Pattern hunter',
    description: 'Solve 10 tactical puzzles.',
    category: 'Tactics',
    icon: 'brain',
    metric: (app) => ({ current: bucketOf(app, 'tactics').solved, target: 10, label: 'Tactics solved' })
  }),
  achievement({
    id: 'tactics-fifty',
    title: 'Tactical arsenal',
    description: 'Solve 50 tactical puzzles.',
    category: 'Tactics',
    icon: 'sparkles',
    metric: (app) => ({ current: bucketOf(app, 'tactics').solved, target: 50, label: 'Tactics solved' })
  }),
  achievement({
    id: 'tactics-ace',
    title: 'Tactics ace',
    description: 'Reach 90% accuracy over at least 20 tactical puzzles.',
    category: 'Tactics',
    icon: 'crosshair',
    metric: (app) => {
      const bucket = bucketOf(app, 'tactics');
      const current = bucket.attempts >= 20 ? Math.round(bucket.accuracy * 10) / 10 : 0;
      return { current, target: 90, label: 'Tactics accuracy (min. 20 attempts)' };
    }
  }),
  achievement({
    id: 'blunder-guard',
    title: 'Blunder guard',
    description: 'Solve five blunder-prevention drills.',
    category: 'Tactics',
    icon: 'shield',
    metric: (app) => ({ current: bucketOf(app, 'blunders').solved, target: 5, label: 'Blunder drills solved' })
  }),
  achievement({
    id: 'opening-student',
    title: 'Opening student',
    description: 'Recall 10 correct opening moves in Opening Practice.',
    category: 'Study',
    icon: 'book',
    metric: (app) => ({ current: bucketOf(app, 'openings').solved, target: 10, label: 'Opening moves correct' })
  }),
  achievement({
    id: 'endgame-basics',
    title: 'Endgame fundamentals',
    description: 'Complete three endgame drills.',
    category: 'Study',
    icon: 'flag',
    metric: (app) => ({ current: bucketOf(app, 'endgames').solved, target: 3, label: 'Endgame drills completed' })
  }),
  achievement({
    id: 'calculator',
    title: 'Calculator',
    description: 'Solve five calculation drills.',
    category: 'Study',
    icon: 'brain',
    metric: (app) => ({ current: bucketOf(app, 'calculation').solved, target: 5, label: 'Calculation drills solved' })
  }),
  achievement({
    id: 'analysis-first',
    title: 'Review habit',
    description: 'Analyse one of your games with the engine.',
    category: 'Study',
    icon: 'activity',
    metric: (app) => ({ current: analysedGames(app).length, target: 1, label: 'Analysed games' })
  }),
  achievement({
    id: 'accurate-game',
    title: 'Clean play',
    description: 'Score 80% accuracy or better in an analysed game of 20+ moves.',
    category: 'Study',
    icon: 'check-circle',
    metric: (app) => {
      const eligible = analysedGames(app).filter((game) => movesOf(game) >= 20);
      const best = eligible.reduce((value, game) => Math.max(value, accuracyOf(game) || 0), 0);
      return { current: Math.round(best * 10) / 10, target: 80, label: 'Best accuracy (20+ move game)' };
    }
  }),
  achievement({
    id: 'clean-game',
    title: 'No blunders',
    description: 'Finish an analysed game of 20+ moves with zero blunders.',
    category: 'Study',
    icon: 'eye',
    metric: (app) => ({
      current: analysedGames(app).filter((game) => movesOf(game) >= 20 && blundersOf(game) === 0).length,
      target: 1,
      label: 'Blunder-free analysed games'
    })
  }),
  achievement({
    id: 'bookworm',
    title: 'Library card',
    description: 'Read five lessons in the chess library.',
    category: 'Study',
    icon: 'library',
    metric: (app) => ({ current: readLessons(app), target: 5, label: 'Library lessons read' })
  }),
  achievement({
    id: 'streak-3',
    title: 'Three in a row',
    description: 'Train on three days in a row.',
    category: 'Consistency',
    icon: 'calendar',
    metric: (app) => ({
      current: Math.max(Number(app?.state?.stats?.streak?.current) || 0, Number(app?.state?.stats?.streak?.best) || 0),
      target: 3,
      label: 'Best training streak (days)'
    })
  }),
  achievement({
    id: 'century-moves',
    title: 'Century',
    description: 'Play 100 moves in the academy.',
    category: 'Consistency',
    icon: 'move',
    metric: (app) => {
      const gameMoves = gamesOf(app).reduce((total, game) => total + movesOf(game), 0);
      const saved = Number(app?.state?.stats?.totals?.moves) || 0;
      return { current: Math.max(gameMoves, saved), target: 100, label: 'Moves played' };
    }
  }),
  achievement({
    id: 'all-rounder',
    title: 'All-round training',
    description: 'Try tactics, endgames, calculation and blunder drills at least once.',
    category: 'Consistency',
    icon: 'compass',
    metric: (app) => ({
      current: ['tactics', 'endgames', 'calculation', 'blunders'].filter((key) => bucketOf(app, key).attempts > 0).length,
      target: 4,
      label: 'Training modes used'
    })
  }),
  achievement({
    id: 'level-five',
    title: 'Squire of the Board',
    description: 'Reach player level 5.',
    category: 'Progress',
    icon: 'trending',
    metric: (app) => ({ current: getProgression(app).level, target: 5, label: 'Player level' })
  }),
  achievement({
    id: 'level-ten',
    title: 'Captain of the Guard',
    description: 'Reach player level 10.',
    category: 'Progress',
    icon: 'crown',
    metric: (app) => ({ current: getProgression(app).level, target: 10, label: 'Player level' })
  }),
  achievement({
    id: 'level-twenty',
    title: 'Master of the Court',
    description: 'Reach player level 20.',
    category: 'Progress',
    icon: 'award',
    metric: (app) => ({ current: getProgression(app).level, target: 20, label: 'Player level' })
  }),
  achievement({
    id: 'quest-first',
    title: 'A crown earned',
    description: 'Claim your first daily or weekly quest reward.',
    category: 'Progress',
    icon: 'check-circle',
    metric: (app) => ({ current: Object.keys(app?.state?.progress?.claims || {}).length, target: 1, label: 'Quest rewards claimed' })
  }),
  achievement({
    id: 'quests-ten',
    title: 'The habit holds',
    description: 'Claim ten quest rewards.',
    category: 'Progress',
    icon: 'calendar',
    metric: (app) => ({ current: Object.keys(app?.state?.progress?.claims || {}).length, target: 10, label: 'Quest rewards claimed' })
  }),
  achievement({
    id: 'season-silver',
    title: 'Silver season',
    description: 'Reach Silver in a monthly practice season.',
    category: 'Progress',
    icon: 'sparkles',
    metric: (app) => ({ current: getProgression(app).season.bestXp, target: 800, label: 'Best season XP' })
  }),
  achievement({
    id: 'season-gold',
    title: 'Gold season',
    description: 'Reach Gold in a monthly practice season.',
    category: 'Progress',
    icon: 'trophy',
    metric: (app) => ({ current: getProgression(app).season.bestXp, target: 1500, label: 'Best season XP' })
  }),
  achievement({
    id: 'guided-first',
    title: 'Learn by doing',
    description: 'Finish your first guided lesson on the board.',
    category: 'Study',
    icon: 'compass',
    metric: (app) => ({ current: Object.keys(app?.state?.study?.guided || {}).length, target: 1, label: 'Guided lessons finished' })
  }),
  achievement({
    id: 'guided-six',
    title: 'The guided path',
    description: 'Finish all five guided lessons.',
    category: 'Study',
    icon: 'book-open',
    metric: (app) => ({ current: Object.keys(app?.state?.study?.guided || {}).length, target: 5, label: 'Guided lessons finished' })
  }),
  achievement({
    id: 'seven-streak',
    title: 'Seven days at the board',
    description: 'Train on seven days in a row.',
    category: 'Consistency',
    icon: 'calendar',
    metric: (app) => ({
      current: Math.max(Number(app?.state?.stats?.streak?.current) || 0, Number(app?.state?.stats?.streak?.best) || 0),
      target: 7,
      label: 'Best training streak (days)'
    })
  }),
  achievement({
    id: 'accuracy-ninety',
    title: 'Clean sheet',
    description: 'Score at least 90% accuracy in an analysed game of 20+ moves.',
    category: 'Study',
    icon: 'crosshair',
    metric: (app) => {
      const best = analysedGames(app)
        .filter((game) => movesOf(game) >= 20)
        .reduce((value, game) => Math.max(value, accuracyOf(game) || 0), 0);
      return { current: Math.round(best * 10) / 10, target: 90, label: 'Best accuracy (20+ move game)' };
    }
  }),
  achievement({
    id: 'vault-clear',
    title: 'The sealed chapter',
    description: 'Defeat both bosses in the Obsidian Vault.',
    category: 'Journey',
    icon: 'shield',
    metric: (app) => {
      const vault = REGIONS.find((region) => region.id === 'obsidian-vault');
      const bosses = vault?.missions.filter((mission) => mission.kind === 'boss') || [];
      return { current: bosses.filter((mission) => entryFor(app, mission.id)).length, target: bosses.length || 2, label: 'Vault bosses defeated' };
    }
  }),
  achievement({
    id: 'all-stars',
    title: 'Every star',
    description: 'Earn 45 journey stars across the campaign.',
    category: 'Journey',
    icon: 'star',
    metric: (app) => ({ current: journeySummary(app).stars, target: 45, label: 'Journey stars earned' })
  })
];

export const ACHIEVEMENTS_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((item) => [item.id, item]));

function unlockedEntry(app, id) {
  const saved = app?.state?.achievements?.[id];
  if (!saved) return null;
  if (typeof saved === 'string') return { unlockedAt: saved };
  return saved;
}

/** Evaluate every achievement. Unlocks are stored once and never repeated. */
export function evaluateAchievements(app) {
  const state = app?.state;
  if (!state || typeof state !== 'object') return [];
  if (!state.achievements || typeof state.achievements !== 'object') state.achievements = {};
  const newly = [];

  for (const item of ACHIEVEMENTS) {
    if (unlockedEntry(app, item.id)) continue;
    let metric;
    try {
      metric = item.metric(app);
    } catch (error) {
      console.warn(`Achievement check failed: ${item.id}`, error);
      continue;
    }
    if (!metric || !Number.isFinite(metric.current) || metric.current < metric.target) continue;
    state.achievements[item.id] = { unlockedAt: new Date().toISOString() };
    newly.push(item);
  }

  if (newly.length) {
    app.save?.();
    app.events?.emit?.('achievements:unlocked', newly);
  }
  return newly;
}

/** Full list with progress, for dashboards and medals panels. */
export function achievementProgress(app) {
  return ACHIEVEMENTS.map((item) => {
    let metric = { current: 0, target: 1, label: '' };
    try {
      metric = item.metric(app);
    } catch { /* keep zero progress */ }
    const current = Number.isFinite(metric.current) ? metric.current : 0;
    const target = Number.isFinite(metric.target) && metric.target > 0 ? metric.target : 1;
    const entry = unlockedEntry(app, item.id);
    const unlocked = Boolean(entry);
    return {
      ...item,
      metric: { ...metric, current, target },
      unlocked,
      unlockedAt: entry?.unlockedAt || null,
      progressPct: unlocked ? 100 : Math.round(clamp((current / target) * 100, 0, 100))
    };
  });
}
