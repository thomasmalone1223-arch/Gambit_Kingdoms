// Local persistence. All progress stays in this browser.
export const STORAGE_KEY = 'chess-academy:v1';

const emptyTrainingBucket = () => ({ attempts: 0, solved: 0, byId: {}, points: 0, lastAt: null });

export function defaultState() {
  return {
    version: 2,
    createdAt: new Date().toISOString(),
    profile: { name: 'Guest', title: 'Student of the game', titleId: 'student', crest: 'wK' },
    settings: {
      boardTheme: 'wood',
      pieceSet: 'cburnett',
      showCoords: true,
      sound: true,
      animation: true,
      teacherMode: 'beginner',
      teacherEnabled: true,
      autoFlip: true,
      defaultLevel: 'casual',
      showEvalBar: true,
      board3d: true,
      visualQuality: 'medium',
      cinematics: true,
      reducedEffects: false
    },
    cosmetics: {
      crown: 'crown-iron',
      finish: 'polished',
      accent: 'gold',
      board: 'obsidian',
      primary: 'ivory',
      secondary: 'obsidian',
      primaryColor: '#e9dfc8',
      secondaryColor: '#1b1d22',
      accentColor: '#d8b477'
    },
    journey: { completed: {} },
    games: [],
    training: {
      openings: emptyTrainingBucket(),
      tactics: emptyTrainingBucket(),
      endgames: emptyTrainingBucket(),
      calculation: emptyTrainingBucket(),
      blunders: emptyTrainingBucket(),
      daily: { date: null, items: {} }
    },
    achievements: {},
    strengthHistory: [],
    stats: {
      streak: { current: 0, best: 0, lastDay: null },
      totals: { moves: 0, minutes: 0, puzzles: 0, drills: 0 }
    },
    playSetup: { level: 'casual', color: 'white', mode: 'ai', timeControl: 'none' },
    pendingJourney: null,
    lastGameId: null,
    study: { read: [], readEver: [], favouriteOpenings: [], guided: {} },
    progress: {
      claims: {},
      activity: {},
      seenLevel: null,
      bestSeasonXp: 0,
      seasonHistory: []
    },
    season: null
  };
}

function mergeDefaults(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (target[key] === undefined) target[key] = value;
    else if (value && typeof value === 'object' && !Array.isArray(value) && typeof target[key] === 'object' && !Array.isArray(target[key])) {
      mergeDefaults(target[key], value);
    }
  }
  return target;
}

export function loadState() {
  const fallback = defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return mergeDefaults(parsed, fallback);
  } catch (error) {
    console.warn('Could not read saved progress:', error);
    return fallback;
  }
}

let saveTimer = null;
let pendingState = null;

export function saveState(state, { immediate = false } = {}) {
  pendingState = state;
  if (immediate) {
    clearTimeout(saveTimer);
    flush();
    return;
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 180);
}

export function flush() {
  if (!pendingState) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pendingState));
  } catch (error) {
    console.warn('Could not save progress:', error);
  }
  pendingState = null;
}

export function resetState() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
  pendingState = null;
  return defaultState();
}

export function exportState(state) {
  return JSON.stringify({
    app: 'GAMBIT Chess Academy',
    exportedAt: new Date().toISOString(),
    data: state
  }, null, 2);
}

export function importState(text) {
  const parsed = JSON.parse(text);
  const data = parsed?.data || parsed;
  if (!data || typeof data !== 'object') throw new Error('This file does not contain academy data.');
  if (!Array.isArray(data.games) && !data.settings) throw new Error('This file is not a Chess Academy backup.');
  return mergeDefaults(data, defaultState());
}

export function recordDailyActivity(state, key) {
  const today = new Date().toISOString().slice(0, 10);
  if (!state.training.daily) state.training.daily = { date: today, items: {} };
  if (state.training.daily.date !== today) {
    state.training.daily = { date: today, items: {} };
  }
  state.training.daily.items[key] = (state.training.daily.items[key] || 0) + 1;

  const last = state.stats.streak.lastDay;
  if (last !== today) {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    state.stats.streak.current = last === yesterday ? (state.stats.streak.current || 0) + 1 : 1;
    state.stats.streak.best = Math.max(state.stats.streak.best || 0, state.stats.streak.current);
    state.stats.streak.lastDay = today;
  }
  saveState(state);
}
