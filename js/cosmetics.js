// Real cosmetic items with unlock rules based on progress that is already recorded.
// There are no purchasable items and no invented inventory.
import { getProgression, getSeason } from './progression.js';

export const CROWNS = [
  { id: 'crown-iron', name: 'Iron Circlet', note: 'The plain crown of a student.', requirement: null },
  { id: 'crown-obsidian', name: 'Obsidian Spire', note: 'A tall shard crown, cut from the citadel.', requirement: { kind: 'games', count: 5, label: 'Finish 5 games' } },
  { id: 'crown-ember', name: 'Ember Diadem', note: 'Six points, each set with a living ember.', requirement: { kind: 'tactics', count: 5, label: 'Solve 5 tactics' } },
  { id: 'crown-frost', name: 'Frost Shard Crown', note: 'Pale points that hold the winter light.', requirement: { kind: 'endgames', count: 3, label: 'Complete 3 endgame drills' } },
  { id: 'crown-celestial', name: 'Celestial Halo', note: 'A ring of gold above the crown.', requirement: { kind: 'bosses', count: 3, label: 'Defeat 3 journey bosses' } },
  { id: 'crown-warden', name: 'Vault Warden Crown', note: 'Four iron guards and a violet seal.', requirement: { kind: 'level', count: 6, label: 'Reach level 6' } },
  { id: 'crown-sovereign', name: 'Vault Sovereign Crown', note: 'A high crown for the king who broke the vault.', requirement: { kind: 'bosses', count: 7, label: 'Defeat all 7 journey bosses' } }
];

export const FINISHES = [
  { id: 'polished', name: 'Polished Plate', note: 'A clean, even sheen with soft reflections.', requirement: null },
  { id: 'obsidian', name: 'Obsidian Lacquer', note: 'Deep black glass with a hard highlight.', requirement: { kind: 'games', count: 10, label: 'Finish 10 games' } },
  { id: 'gilt', name: 'Royal Gilt', note: 'Liquid gold over the whole figure.', requirement: { kind: 'wins', count: 3, label: 'Win 3 games' } },
  { id: 'ivory', name: 'Old Ivory', note: 'A warm, dry finish like a carved heirloom.', requirement: { kind: 'analyses', count: 1, label: 'Analyse 1 game' } },
  { id: 'bronze', name: 'Bronze Vow', note: 'A warm bronze finish that remembers every game.', requirement: { kind: 'level', count: 4, label: 'Reach level 4' } },
  { id: 'pearl', name: 'Moon Pearl', note: 'A soft pearl sheen for the patient player.', requirement: { kind: 'seasonXp', count: 800, label: 'Reach Silver in a season' } }
];

export const ACCENTS = [
  { id: 'gold', name: 'Champagne Gold', color: '#d8b477', requirement: null },
  { id: 'ember', name: 'Ember Copper', color: '#d9794a', requirement: { kind: 'tactics', count: 10, label: 'Solve 10 tactics' } },
  { id: 'frost', name: 'Frost Silver', color: '#b8d5e2', requirement: { kind: 'endgames', count: 5, label: 'Complete 5 endgame drills' } },
  { id: 'verdant', name: 'Verdant Brass', color: '#a8c090', requirement: { kind: 'wins', count: 1, label: 'Win 1 game' } },
  { id: 'crimson', name: 'Crimson Alloy', color: '#c96a68', requirement: { kind: 'journey', count: 5, label: 'Clear 5 journey encounters' } },
  { id: 'lapis', name: 'Lapis Nocturne', color: '#6f8fd5', requirement: { kind: 'seasonXp', count: 800, label: 'Reach Silver in a season' } },
  { id: 'rose-gold', name: 'Rose Gold', color: '#d7a29b', requirement: { kind: 'quests', count: 8, label: 'Claim 8 quests' } },
  { id: 'vault-violet', name: 'Vault Violet', color: '#b49ad9', requirement: { kind: 'level', count: 10, label: 'Reach level 10' } }
];

export const BOARDS = [
  { id: 'obsidian', name: 'Obsidian Hall', note: 'Black stone, ivory squares and a gold rim.', theme: 'obsidian', requirement: null },
  { id: 'royal', name: 'Royal Walnut', note: 'Warm wood with a champagne edge.', theme: 'royal', requirement: { kind: 'wins', count: 1, label: 'Win 1 game' } },
  { id: 'ember', name: 'Ember Court', note: 'Burnt umber and copper light.', theme: 'ember', requirement: { kind: 'tactics', count: 5, label: 'Solve 5 tactics' } },
  { id: 'frost', name: 'Frost Keep', note: 'Blue slate under a cold sky.', theme: 'frost', requirement: { kind: 'endgames', count: 3, label: 'Complete 3 endgame drills' } },
  { id: 'celestial', name: 'Celestial Hall', note: 'Indigo tile under a halo of gold.', theme: 'celestial', requirement: { kind: 'bosses', count: 5, label: 'Defeat the five chapter bosses' } },
  { id: 'vault', name: 'Vault of Glass', note: 'Black glass and violet light from the sealed chapter.', theme: 'vault', requirement: { kind: 'bosses', count: 7, label: 'Defeat all 7 journey bosses' } }
];

export const PRIMARY_COLORS = [
  { id: 'ivory', name: 'Ivory', color: '#e9dfc8' },
  { id: 'bone', name: 'Old Bone', color: '#d8cbb0' },
  { id: 'ash', name: 'Ash Marble', color: '#c9c7c2' },
  { id: 'sand', name: 'Desert Sand', color: '#dcc59a' }
];

export const SECONDARY_COLORS = [
  { id: 'obsidian', name: 'Obsidian', color: '#1b1d22' },
  { id: 'graphite', name: 'Graphite', color: '#2b2e35' },
  { id: 'umber', name: 'Umber', color: '#2a211b' },
  { id: 'midnight', name: 'Midnight', color: '#1a2030' }
];

export const DEFAULT_COSMETICS = {
  crown: 'crown-iron',
  finish: 'polished',
  accent: 'gold',
  board: 'obsidian',
  primary: 'ivory',
  secondary: 'obsidian',
  primaryColor: '#e9dfc8',
  secondaryColor: '#1b1d22',
  accentColor: '#d8b477'
};

const byId = (list, id) => list.find((item) => item.id === id) || list[0];

export function cosmeticProgress(app) {
  const state = app?.state || {};
  const games = Array.isArray(state.games) ? state.games : [];
  const wins = games.filter((game) => game.result === 'win').length;
  const analyses = games.filter((game) => game.analysis).length;
  const journey = state.journey?.completed || {};
  const cleared = Object.keys(journey).length;
  const bosses = Object.values(journey).filter((entry) => entry?.boss).length;
  const level = getProgression(app).level;
  const season = getSeason(app);
  const quests = Object.keys(state.progress?.claims || {}).length;
  return {
    games: games.length,
    wins,
    analyses,
    tactics: Number(state.training?.tactics?.solved || 0),
    endgames: Number(state.training?.endgames?.solved || 0),
    journey: cleared,
    bosses,
    level,
    quests,
    seasonXp: Math.max(season.xp, season.bestXp)
  };
}

export function isUnlocked(item, app) {
  if (!item?.requirement) return true;
  const progress = cosmeticProgress(app);
  return Number(progress[item.requirement.kind] || 0) >= item.requirement.count;
}

export function requirementLabel(item) {
  return item?.requirement?.label || 'Available';
}

export function ensureCosmetics(app) {
  const state = app.state;
  state.cosmetics = { ...DEFAULT_COSMETICS, ...(state.cosmetics || {}) };
  const c = state.cosmetics;
  // A saved item can become invalid only if data is edited or imported. Repair each slot.
  if (!CROWNS.some((item) => item.id === c.crown)) c.crown = DEFAULT_COSMETICS.crown;
  if (!FINISHES.some((item) => item.id === c.finish)) c.finish = DEFAULT_COSMETICS.finish;
  if (!ACCENTS.some((item) => item.id === c.accent)) c.accent = DEFAULT_COSMETICS.accent;
  if (!BOARDS.some((item) => item.id === c.board)) c.board = DEFAULT_COSMETICS.board;
  if (!PRIMARY_COLORS.some((item) => item.id === c.primary)) c.primary = DEFAULT_COSMETICS.primary;
  if (!SECONDARY_COLORS.some((item) => item.id === c.secondary)) c.secondary = DEFAULT_COSMETICS.secondary;
  c.primaryColor = byId(PRIMARY_COLORS, c.primary).color;
  c.secondaryColor = byId(SECONDARY_COLORS, c.secondary).color;
  c.accentColor = byId(ACCENTS, c.accent).color;
  return c;
}

export function equip(app, slot, id) {
  const c = ensureCosmetics(app);
  const lists = { crown: CROWNS, finish: FINISHES, accent: ACCENTS, board: BOARDS };
  const item = lists[slot]?.find((entry) => entry.id === id);
  if (!item) return { ok: false, message: 'Unknown item.' };
  if (!isUnlocked(item, app)) return { ok: false, message: item.requirement?.label || 'Locked' };
  c[slot] = item.id;
  if (slot === 'accent') c.accentColor = item.color;
  app.save();
  app.events.emit('cosmetics:changed', c);
  return { ok: true, item };
}

export function setColor(app, slot, colorId) {
  const c = ensureCosmetics(app);
  if (slot === 'primary') {
    const item = byId(PRIMARY_COLORS, colorId);
    c.primary = item.id;
    c.primaryColor = item.color;
  } else {
    const item = byId(SECONDARY_COLORS, colorId);
    c.secondary = item.id;
    c.secondaryColor = item.color;
  }
  app.save();
  app.events.emit('cosmetics:changed', c);
  return c;
}

export function boardThemeFor(app) {
  const c = ensureCosmetics(app);
  return byId(BOARDS, c.board).theme || 'obsidian';
}

export function crownFor(app) {
  return ensureCosmetics(app).crown;
}

export function totalUnlocked(app) {
  return [...CROWNS, ...FINISHES, ...ACCENTS, ...BOARDS].filter((item) => isUnlocked(item, app)).length;
}
