// Daily and weekly quests built from real saved activity.
// A quest can only be claimed once per period, and quest XP feeds the level and season.
import {
  activityBetween, dateKey, ensureProgression, syncLevel
} from './progression.js';

const DAY = 86400000;

const num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const arrayOf = (value) => (Array.isArray(value) ? value.filter(Boolean) : []);
const resultOf = (game) => {
  const raw = game?.result;
  if (typeof raw !== 'string') return null;
  const value = raw.trim().toLowerCase();
  if (['win', 'won', 'w', '1'].includes(value)) return 'win';
  if (['loss', 'lost', 'l', '0'].includes(value)) return 'loss';
  if (['draw', 'drawn', 'd', '0.5', '1/2', '½'].includes(value)) return 'draw';
  return null;
};
const dayOfYear = (date = new Date()) => {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / DAY) + 1;
};
const startOfWeek = (date = new Date()) => {
  const day = (date.getUTCDay() + 6) % 7;
  return dateKey(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - day)));
};

function analysisDate(game) {
  return game?.analysis?.assessedAt || game?.analysis?.analysedAt || game?.analysis?.date || null;
}

// Counts for one date range. Saved games, Journey clears and the activity log
// are separate sources, so each metric takes the largest honest value instead of
// adding them together and counting the same work twice.
function countsBetween(app, start, end) {
  const state = app?.state || {};
  const activity = activityBetween(app, start, end);
  const today = dateKey();
  const daily = state.training?.daily?.date === today ? state.training.daily.items || {} : {};
  const inRange = (value) => {
    const key = dateKey(value);
    return Boolean(key) && key >= start && key <= end;
  };
  const games = arrayOf(state.games).filter((game) => inRange(game.date));
  const journey = Object.values(state.journey?.completed || {}).filter((entry) => inRange(entry?.date));
  const dailyValue = (key) => (start === today ? num(daily[key]) : 0);
  return {
    activity,
    daily,
    games,
    journey,
    today,
    game: Math.max(num(activity.game), dailyValue('game'), games.length),
    win: Math.max(num(activity.win), games.filter((game) => resultOf(game) === 'win').length),
    tactics: Math.max(num(activity.tactics), dailyValue('tactics')),
    endgames: Math.max(num(activity.endgames), dailyValue('endgames')),
    calculation: Math.max(num(activity.calculation), dailyValue('calculation')),
    blunders: Math.max(num(activity.blunders), dailyValue('blunders')),
    openings: Math.max(num(activity.openings), dailyValue('openings')),
    lesson: Math.max(num(activity.lesson), dailyValue('lesson')),
    guided: Math.max(num(activity.guided), dailyValue('guided')),
    analysis: Math.max(num(activity.analysis), games.filter((game) => analysisDate(game) && inRange(analysisDate(game))).length),
    journey: journey.length
  };
}

function baseCounts(app) {
  const today = dateKey();
  return countsBetween(app, today, today);
}

function weekCounts(app) {
  const start = startOfWeek();
  return { ...countsBetween(app, start, dateKey()), start };
}

const DAILY_POOL = [
  { id: 'tactics', title: 'Sharpen the pattern', description: 'Solve 3 tactics today.', icon: 'target', href: '#/train', xp: 35, target: 3, metric: (c) => c.tactics },
  { id: 'drills', title: 'Technique work', description: 'Complete 2 endgame, calculation or blunder drills today.', icon: 'shield', href: '#/train', xp: 35, target: 2, metric: (c) => c.endgames + c.calculation + c.blunders },
  { id: 'study', title: 'Study one idea', description: 'Read a lesson or finish a guided lesson today.', icon: 'book', href: '#/library', xp: 30, target: 1, metric: (c) => c.lesson + c.guided },
  { id: 'analysis', title: 'Review your game', description: 'Analyse one finished game today.', icon: 'activity', href: '#/analysis', xp: 35, target: 1, metric: (c) => c.analysis },
  { id: 'journey', title: 'Advance the campaign', description: 'Clear one Journey encounter today.', icon: 'map', href: '#/journey', xp: 45, target: 1, metric: (c) => c.journey }
];

const WEEKLY_POOL = [
  { id: 'wins', title: 'Three victories', description: 'Win 3 games this week.', icon: 'trophy', href: '#/play', xp: 100, target: 3, metric: (c) => c.win },
  { id: 'tactics', title: 'Tactical week', description: 'Solve 12 tactics this week.', icon: 'target', href: '#/train', xp: 110, target: 12, metric: (c) => c.tactics },
  { id: 'drills', title: 'Complete training', description: 'Complete 6 training drills this week.', icon: 'shield', href: '#/train', xp: 100, target: 6, metric: (c) => c.endgames + c.calculation + c.blunders },
  { id: 'analysis', title: 'Study your games', description: 'Analyse 2 games this week.', icon: 'activity', href: '#/analysis', xp: 90, target: 2, metric: (c) => c.analysis },
  { id: 'journey', title: 'Campaign push', description: 'Clear 2 Journey encounters this week.', icon: 'map', href: '#/journey', xp: 120, target: 2, metric: (c) => c.journey },
  { id: 'study', title: 'Lesson habit', description: 'Finish 3 lessons or guided lessons this week.', icon: 'book', href: '#/library', xp: 90, target: 3, metric: (c) => c.lesson + c.guided }
];

function rotating(pool, count, seed) {
  const result = [];
  const offset = Math.abs(seed) % pool.length;
  for (let i = 0; i < count; i += 1) result.push(pool[(offset + i) % pool.length]);
  return result;
}

function claimKey(scope, period, id) {
  return `${scope}:${period}:${id}`;
}

function claimed(app, scope, period, id) {
  return Boolean(app?.state?.progress?.claims?.[claimKey(scope, period, id)]);
}

function decorate(app, quest, scope, period, counts) {
  const current = Math.max(0, Math.min(quest.target, num(quest.metric(counts))));
  return {
    ...quest,
    scope,
    period,
    key: claimKey(scope, period, quest.id),
    current,
    progress: Math.round((current / Math.max(1, quest.target)) * 100),
    done: current >= quest.target,
    claimed: claimed(app, scope, period, quest.id)
  };
}

export function getDailyQuests(app) {
  ensureProgression(app);
  const counts = baseCounts(app);
  const pool = rotating(DAILY_POOL, 2, dayOfYear());
  const quests = [
    { id: 'play', title: 'Enter the board', description: 'Finish one game today.', icon: 'swords', href: '#/play', xp: 30, target: 1, metric: (c) => c.game },
    ...pool
  ];
  return quests.map((quest) => decorate(app, quest, 'daily', counts.today, counts));
}

export function getWeeklyQuests(app) {
  ensureProgression(app);
  const counts = weekCounts(app);
  const pool = rotating(WEEKLY_POOL, 2, Math.floor(dayOfYear() / 7));
  const quests = [
    { id: 'play', title: 'Five games', description: 'Finish 5 games this week.', icon: 'swords', href: '#/play', xp: 90, target: 5, metric: (c) => c.game },
    ...pool
  ];
  return quests.map((quest) => decorate(app, quest, 'weekly', counts.start, counts));
}

function bonusState(app, scope) {
  const quests = scope === 'daily' ? getDailyQuests(app) : getWeeklyQuests(app);
  const period = scope === 'daily' ? dateKey() : startOfWeek();
  const id = scope === 'daily' ? 'crown' : 'chest';
  const key = claimKey(scope, period, id);
  return {
    scope,
    period,
    key,
    xp: scope === 'daily' ? 60 : 120,
    title: scope === 'daily' ? 'Daily crown' : 'Weekly chest',
    description: scope === 'daily' ? 'Claim all three daily quests.' : 'Claim all three weekly quests.',
    allDone: quests.every((quest) => quest.claimed),
    claimed: Boolean(app?.state?.progress?.claims?.[key])
  };
}

export function getDailyCrown(app) {
  return bonusState(app, 'daily');
}

export function getWeeklyChest(app) {
  return bonusState(app, 'weekly');
}

export function getQuestSummary(app) {
  const daily = getDailyQuests(app);
  const weekly = getWeeklyQuests(app);
  const dailyDone = daily.filter((quest) => quest.claimed).length;
  const weeklyDone = weekly.filter((quest) => quest.claimed).length;
  const claims = app?.state?.progress?.claims || {};
  const bonusXp = [`daily:${dateKey()}:crown`, `weekly:${startOfWeek()}:chest`]
    .reduce((total, key) => total + num(claims[key]?.xp), 0);
  const dailyXp = daily.filter((quest) => quest.claimed).reduce((sum, quest) => sum + quest.xp, 0);
  const weeklyXp = weekly.filter((quest) => quest.claimed).reduce((sum, quest) => sum + quest.xp, 0);
  return {
    daily,
    weekly,
    dailyDone,
    weeklyDone,
    dailyTotal: daily.length,
    weeklyTotal: weekly.length,
    dailyPercent: Math.round((dailyDone / daily.length) * 100),
    weeklyPercent: Math.round((weeklyDone / weekly.length) * 100),
    dailyXp,
    weeklyXp,
    claimedXp: dailyXp + weeklyXp + bonusXp,
    resets: {
      daily: 'Resets at midnight UTC',
      weekly: `Week of ${startOfWeek()} · resets Monday`
    }
  };
}

export function claimQuest(app, questOrId, scope = 'daily') {
  ensureProgression(app);
  const quests = scope === 'daily' ? getDailyQuests(app) : getWeeklyQuests(app);
  const quest = typeof questOrId === 'string' ? quests.find((item) => item.id === questOrId) : quests.find((item) => item.id === questOrId?.id);
  if (!quest) return { ok: false, message: 'That quest is not active.' };
  if (quest.claimed) return { ok: false, message: 'This quest is already claimed.' };
  if (!quest.done) return { ok: false, message: 'Finish the quest first.' };
  app.state.progress.claims[quest.key] = {
    at: new Date().toISOString(),
    xp: quest.xp,
    scope: quest.scope,
    period: quest.period,
    id: quest.id
  };
  app.save({ immediate: true });
  app.events?.emit?.('quest:claimed', { quest });
  const level = syncLevel(app);
  return { ok: true, quest, level };
}

export function claimBonus(app, scope = 'daily') {
  ensureProgression(app);
  const bonus = bonusState(app, scope);
  if (bonus.claimed) return { ok: false, message: 'This bonus is already claimed.' };
  if (!bonus.allDone) return { ok: false, message: 'Claim all three quests first.' };
  app.state.progress.claims[bonus.key] = {
    at: new Date().toISOString(),
    xp: bonus.xp,
    scope,
    period: bonus.period,
    id: scope === 'daily' ? 'crown' : 'chest'
  };
  app.save({ immediate: true });
  app.events?.emit?.('quest:claimed', { bonus });
  const level = syncLevel(app);
  return { ok: true, bonus, level };
}

export function questsForRecommendations(app) {
  const daily = getDailyQuests(app);
  return daily.filter((quest) => !quest.claimed).sort((a, b) => Number(b.done) - Number(a.done) || b.progress - a.progress)[0] || null;
}
