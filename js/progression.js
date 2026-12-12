// Player progression, levels, titles and the monthly practice season.
// Every number here is derived from saved activity. Nothing is bought or invented.
import { allMissions, journeySummary } from './journey.js';

export const MAX_LEVEL = 60;
export const TITLES = [
  { id: 'student', name: 'Student of the game', level: 1, blurb: 'Every master started here.' },
  { id: 'page', name: 'Page of the Court', level: 3, blurb: 'You know the board and its rules.' },
  { id: 'squire', name: 'Squire of the Board', level: 5, blurb: 'Practice is becoming a habit.' },
  { id: 'knight', name: 'Knight of the Academy', level: 7, blurb: 'Your results show real intent.' },
  { id: 'captain', name: 'Captain of the Guard', level: 9, blurb: 'You can carry a plan into a game.' },
  { id: 'warden', name: 'Warden of the Obsidian', level: 12, blurb: 'The middle game no longer frightens you.' },
  { id: 'champion', name: 'Champion of the Realm', level: 15, blurb: 'A complete player, still learning.' },
  { id: 'master', name: 'Master of the Court', level: 18, blurb: 'Technique and calculation agree.' },
  { id: 'grandmaster', name: 'Grandmaster', level: 22, blurb: 'A long road, walked with purpose.' },
  { id: 'sovereign', name: 'Sovereign of the Board', level: 26, blurb: 'The board answers to you.' },
  { id: 'vault-sovereign', name: 'Crownless King', level: 1, campaign: true, blurb: 'You broke the Obsidian Vault.' }
];

export const SEASON_TIERS = [
  { id: 'ash', name: 'Ash', xp: 0, color: '#8a8175', reward: 'Season entry' },
  { id: 'bronze', name: 'Bronze', xp: 300, color: '#b67b4d', reward: 'Bronze badge · best-month record' },
  { id: 'silver', name: 'Silver', xp: 800, color: '#bcc5cb', reward: 'Silver badge · Lapis accent in the Armoury' },
  { id: 'gold', name: 'Gold', xp: 1500, color: '#d9b57a', reward: 'Gold badge · best-month record' },
  { id: 'obsidian', name: 'Obsidian', xp: 2400, color: '#a08cc8', reward: 'Obsidian badge · best-month record' },
  { id: 'celestial', name: 'Celestial', xp: 3600, color: '#9fc9dc', reward: 'Celestial badge · best-month record' },
  { id: 'sovereign', name: 'Sovereign', xp: 5000, color: '#e5c68e', reward: 'Sovereign badge · best-month record' }
];

const MONTH_NAMES = [
  'Season of the Long Night', 'Season of the Iron Gate', 'Season of the First Thaw',
  'Season of Green Banners', 'Season of the Open Road', 'Season of the Sunlit Court',
  'Season of the Ember Sky', 'Season of the Harvest', 'Season of the Turning Leaf',
  'Season of the Black Glass', 'Season of the Quiet Snow', 'Season of the Crown'
];

const DAY = 86400000;
const MAX_ACTIVITY_DAYS = 120;

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const arrayOf = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);
const dateKey = (value = new Date()) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};
const monthId = (value = new Date()) => dateKey(value).slice(0, 7);
const resultOf = (game) => {
  const raw = game?.result ?? game?.playerResult;
  if (typeof raw !== 'string') return null;
  const value = raw.trim().toLowerCase();
  if (['win', 'won', 'w', '1'].includes(value)) return 'win';
  if (['loss', 'lost', 'l', '0'].includes(value)) return 'loss';
  if (['draw', 'drawn', 'd', '0.5', '1/2', '½'].includes(value)) return 'draw';
  return null;
};
const valueOf = (type) => ({ p: 1, n: 3, b: 3, r: 5, q: 9 }[type] || 0);

function bucketOf(state, key) {
  const bucket = state.training?.[key];
  if (!bucket || typeof bucket !== 'object') return { attempts: 0, solved: 0, correct: 0, total: 0 };
  const moveTotal = Math.max(0, Math.round(num(bucket.total)));
  const moveCorrect = Math.max(0, Math.round(num(bucket.correct)));
  return {
    attempts: Math.max(0, Math.round(num(bucket.attempts))),
    solved: Math.max(0, Math.round(num(bucket.solved))),
    correct: Math.min(moveCorrect, moveTotal || moveCorrect),
    total: moveTotal
  };
}

export function thresholdForLevel(level) {
  if (level <= 1) return 0;
  const n = Math.max(0, Math.round(level) - 1);
  return Math.round(100 * n + 25 * n * n);
}

export function levelFromXp(xp) {
  const value = Math.max(0, num(xp));
  let level = 1;
  while (level < MAX_LEVEL && value >= thresholdForLevel(level + 1)) level += 1;
  return level;
}

export function levelInfo(xp) {
  const value = Math.max(0, Math.round(num(xp)));
  const level = levelFromXp(value);
  const max = level >= MAX_LEVEL;
  const start = thresholdForLevel(level);
  const end = max ? value : thresholdForLevel(level + 1);
  const need = Math.max(1, end - start);
  return {
    level,
    max,
    xp: value,
    start,
    end,
    into: max ? need : Math.max(0, value - start),
    need,
    remaining: max ? 0 : Math.max(0, end - value),
    percent: max ? 100 : Math.min(100, Math.max(0, ((value - start) / need) * 100))
  };
}

export function titleForLevel(level) {
  return [...TITLES].filter((title) => !title.campaign && title.level <= level).pop() || TITLES[0];
}

export function titleById(id) {
  return TITLES.find((title) => title.id === id) || null;
}

export function seasonInfo(seasonId = monthId()) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(seasonId));
  const now = new Date();
  const year = match ? Number(match[1]) : now.getFullYear();
  const month = match ? Math.max(1, Math.min(12, Number(match[2]))) : now.getMonth() + 1;
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);
  const id = `${year}-${String(month).padStart(2, '0')}`;
  return {
    id,
    name: MONTH_NAMES[month - 1],
    monthName: start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
    start: dateKey(start),
    end: dateKey(end),
    daysLeft: Math.max(0, Math.ceil((end.getTime() - now.getTime()) / DAY)),
    percentThrough: Math.min(100, Math.max(0, ((now - start) / Math.max(1, end - start)) * 100))
  };
}

export function seasonTier(xp) {
  const value = Math.max(0, num(xp));
  let index = 0;
  for (let i = 0; i < SEASON_TIERS.length; i += 1) {
    if (value >= SEASON_TIERS[i].xp) index = i;
  }
  const current = SEASON_TIERS[index];
  const next = SEASON_TIERS[index + 1] || null;
  const span = next ? Math.max(1, next.xp - current.xp) : 1;
  return {
    ...current,
    index,
    next,
    progress: next ? Math.min(100, Math.max(0, ((value - current.xp) / span) * 100)) : 100,
    toNext: next ? Math.max(0, next.xp - value) : 0
  };
}

export function ensureProgression(app) {
  const state = app?.state;
  if (!state) return null;
  if (!state.progress || typeof state.progress !== 'object') state.progress = {};
  const progress = state.progress;
  if (!progress.claims || typeof progress.claims !== 'object') progress.claims = {};
  if (!progress.activity || typeof progress.activity !== 'object') progress.activity = {};
  if (!state.study || typeof state.study !== 'object') state.study = {};
  if (!Array.isArray(state.study.readEver)) state.study.readEver = [];
  if (!state.study.guided || typeof state.study.guided !== 'object') state.study.guided = {};
  if (!state.profile || typeof state.profile !== 'object') state.profile = {};
  if (!state.profile.titleId) state.profile.titleId = 'student';
  if (!state.profile.crest || !['wK', 'wQ', 'wN', 'bK'].includes(state.profile.crest)) state.profile.crest = 'wK';

  const xp = xpBreakdown(app).total;
  if (progress.seenLevel === null || progress.seenLevel === undefined) {
    progress.seenLevel = levelFromXp(xp);
  }
  if (!Number.isFinite(Number(progress.bestSeasonXp))) progress.bestSeasonXp = 0;
  if (!Array.isArray(progress.seasonHistory)) progress.seasonHistory = [];
  ensureSeason(app);
  return progress;
}

/** Add a dated activity count. Storage calls this for every drill, game and lesson. */
export function recordActivity(app, key, amount = 1) {
  if (!app?.state || !key) return;
  const progress = ensureProgression(app);
  const today = dateKey();
  if (!progress.activity[today] || typeof progress.activity[today] !== 'object') progress.activity[today] = {};
  progress.activity[today][key] = Math.max(0, num(progress.activity[today][key]) + Math.max(1, num(amount, 1)));
  const cutoff = dateKey(new Date(Date.now() - MAX_ACTIVITY_DAYS * DAY));
  for (const day of Object.keys(progress.activity)) {
    if (day < cutoff) delete progress.activity[day];
  }
}

export function activityBetween(app, fromDate = '', toDate = dateKey()) {
  const activity = app?.state?.progress?.activity;
  const result = {};
  if (!activity || typeof activity !== 'object') return result;
  for (const [day, entries] of Object.entries(activity)) {
    if (day < fromDate || day > toDate || !entries || typeof entries !== 'object') continue;
    for (const [key, value] of Object.entries(entries)) {
      result[key] = num(result[key]) + Math.max(0, num(value));
    }
  }
  return result;
}

function gameXp(game) {
  const result = resultOf(game);
  if (!result) return 0;
  const elo = num(game.levelElo ?? game.opponentElo, 800);
  return 20 + (result === 'win' ? 15 : result === 'draw' ? 8 : 0) + (elo >= 1400 ? 5 : 0);
}

function analysisDate(game) {
  return game?.analysis?.assessedAt || game?.analysis?.analysedAt || game?.analysis?.date || null;
}

export function xpBreakdown(app, since = null, { season = false, until = null } = {}) {
  const state = app?.state || {};
  const inRange = (value) => {
    if (!since && !until) return true;
    const key = dateKey(value);
    if (!key) return false;
    if (since && key < since) return false;
    if (until && key >= until) return false;
    return true;
  };
  const games = arrayOf(state.games);
  const journey = state.journey?.completed || {};
  const achievements = state.achievements || {};
  const read = new Set(arrayOf(state.study?.readEver));
  const guided = state.study?.guided && typeof state.study.guided === 'object' ? state.study.guided : {};
  const breakdown = { games: 0, training: 0, journey: 0, achievements: 0, study: 0, quests: 0, total: 0 };

  if (!season) {
    breakdown.games = games.reduce((sum, game) => sum + gameXp(game), 0);
    for (const key of ['tactics', 'endgames', 'calculation', 'blunders']) {
      const bucket = bucketOf(state, key);
      breakdown.training += bucket.attempts * 2 + bucket.solved * 8;
    }
    const openings = bucketOf(state, 'openings');
    if (openings.total) breakdown.training += openings.total + openings.correct * 3;
    else breakdown.training += openings.attempts * 2 + openings.solved * 4;
    for (const { mission } of allMissions()) {
      const entry = journey[mission.id];
      if (!entry) continue;
      breakdown.journey += 35 + (mission.kind === 'boss' ? 45 : 0) + Math.max(0, num(entry.stars)) * 8;
    }
    breakdown.achievements = Object.keys(achievements).length * 40;
    breakdown.study += read.size * 12;
    breakdown.study += Object.keys(guided).length * 25;
    breakdown.study += games.filter((game) => game.analysis).length * 15;
    breakdown.quests = Object.values(state.progress?.claims || {}).reduce((sum, claim) => sum + Math.max(0, num(claim?.xp)), 0);
  } else {
    const start = since || seasonInfo().start;
    breakdown.games = games.filter((game) => inRange(game.date)).reduce((sum, game) => sum + gameXp(game), 0);
    const activity = activityBetween(app, start);
    for (const key of ['tactics', 'endgames', 'calculation', 'blunders']) {
      breakdown.training += Math.max(0, num(activity[key])) * 6;
    }
    breakdown.training += Math.max(0, num(activity.openings)) * 3;
    breakdown.study += Math.max(0, num(activity.lesson)) * 12;
    breakdown.study += Math.max(0, num(activity.guided)) * 25;
    breakdown.study += games.filter((game) => game.analysis && inRange(analysisDate(game))).length * 15;
    for (const entry of Object.values(journey)) {
      if (!inRange(entry?.date)) continue;
      breakdown.journey += 35 + (entry.boss ? 45 : 0) + Math.max(0, num(entry.stars)) * 8;
    }
    breakdown.achievements = Object.values(achievements).filter((entry) => inRange(entry?.unlockedAt)).length * 40;
    breakdown.quests = Object.values(state.progress?.claims || {}).filter((claim) => inRange(claim?.at)).reduce((sum, claim) => sum + Math.max(0, num(claim?.xp)), 0);
  }

  breakdown.total = Object.entries(breakdown)
    .filter(([key]) => key !== 'total')
    .reduce((sum, [, value]) => sum + value, 0);
  return breakdown;
}

function previousSeason(app) {
  const season = app?.state?.season;
  if (!season?.id) return null;
  const info = seasonInfo(season.id);
  const xp = xpBreakdown(app, info.start, { season: true, until: info.end }).total;
  const tier = seasonTier(xp);
  return { id: season.id, name: info.name, xp, tier: tier.name, tierId: tier.id, at: new Date().toISOString() };
}

export function ensureSeason(app) {
  const state = app?.state;
  if (!state) return null;
  if (!state.progress) state.progress = {};
  const progress = state.progress;
  const current = seasonInfo();
  if (state.season && state.season.id !== current.id) {
    const old = previousSeason(app);
    if (old) {
      progress.seasonHistory = [old, ...(Array.isArray(progress.seasonHistory) ? progress.seasonHistory : [])].slice(0, 8);
      progress.bestSeasonXp = Math.max(num(progress.bestSeasonXp), old.xp);
    }
  }
  if (!state.season || state.season.id !== current.id) {
    state.season = { id: current.id, startedAt: new Date().toISOString(), createdAt: new Date().toISOString() };
    app.save?.();
  }
  if (!progress.seasonHistory) progress.seasonHistory = [];
  return state.season;
}

export function getSeason(app) {
  ensureProgression(app);
  ensureSeason(app);
  const info = seasonInfo();
  const xp = xpBreakdown(app, info.start, { season: true }).total;
  const bestXp = Math.max(num(app.state.progress?.bestSeasonXp), xp);
  const tier = seasonTier(xp);
  const bestTier = seasonTier(bestXp);
  return {
    ...info,
    xp,
    bestXp,
    tier,
    bestTier,
    history: arrayOf(app.state.progress?.seasonHistory),
    next: tier.next,
    percent: tier.progress
  };
}

export function availableTitles(app) {
  const level = levelFromXp(xpBreakdown(app).total);
  const journey = journeySummary(app);
  return TITLES.filter((title) => title.campaign ? journey.bosses >= journey.bossesTotal && journey.bossesTotal > 0 : title.level <= level);
}

export function profileTitle(app) {
  ensureProgression(app);
  const available = availableTitles(app);
  const selected = available.find((title) => title.id === app.state.profile.titleId);
  const title = selected || [...available].sort((a, b) => b.level - a.level)[0] || TITLES[0];
  if (app.state.profile.titleId !== title.id) app.state.profile.titleId = title.id;
  app.state.profile.title = title.name;
  return title;
}

export function setProfile(app, { name, titleId, crest } = {}) {
  ensureProgression(app);
  const cleanName = String(name || '').trim().slice(0, 28);
  if (cleanName.length >= 2) app.state.profile.name = cleanName;
  if (titleId) {
    const available = availableTitles(app);
    if (available.some((title) => title.id === titleId)) app.state.profile.titleId = titleId;
  }
  if (crest && ['wK', 'wQ', 'wN', 'bK'].includes(crest)) app.state.profile.crest = crest;
  profileTitle(app);
  app.save({ immediate: true });
  app.events?.emit?.('profile:changed', app.state.profile);
  syncLevel(app);
  return app.state.profile;
}

export function getProgression(app) {
  ensureProgression(app);
  const breakdown = xpBreakdown(app);
  const info = levelInfo(breakdown.total);
  const available = availableTitles(app);
  const nextTitle = TITLES
    .filter((title) => !title.campaign && title.level > info.level)
    .sort((a, b) => a.level - b.level)[0] || null;
  const season = getSeason(app);
  return {
    ...info,
    percent: info.percent,
    breakdown,
    title: profileTitle(app),
    availableTitles: available,
    nextTitle,
    season,
    campaign: journeySummary(app)
  };
}

/** Detect a new level, remember it, and let the shell celebrate it once. */
export function syncLevel(app) {
  if (!app?.state) return null;
  ensureProgression(app);
  const info = levelInfo(xpBreakdown(app).total);
  const progress = app.state.progress;
  const seen = Number(progress.seenLevel);
  if (!Number.isFinite(seen)) {
    progress.seenLevel = info.level;
    return null;
  }
  if (info.level <= seen) return null;
  progress.seenLevel = info.level;
  const title = titleForLevel(info.level);
  const detail = {
    level: info.level,
    title,
    nextTitle: TITLES.filter((item) => !item.campaign && item.level > info.level).sort((a, b) => a.level - b.level)[0] || null,
    season: getSeason(app)
  };
  app.save();
  app.events?.emit?.('progress:levelup', detail);
  return detail;
}

/** Rows for a compact season reward track. */
export function seasonRewards(app) {
  const season = getSeason(app);
  return SEASON_TIERS.map((tier) => ({
    ...tier,
    reached: season.bestXp >= tier.xp,
    current: season.tier.id === tier.id
  }));
}

export function recordForGame(game) {
  return gameXp(game);
}

export function materialValue(pieces = []) {
  return pieces.reduce((sum, piece) => sum + valueOf(piece?.type), 0);
}

export { dateKey, monthId };
