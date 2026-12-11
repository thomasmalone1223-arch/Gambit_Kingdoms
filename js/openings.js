// Opening data access: lichess-org/chess-openings (CC0) + curated guides.
import { Chess } from '../vendor/chess.js';
import { GUIDES } from '../data/openings-guides.js';

export { GUIDES };

export const OPENINGS = [];
export let META = null;
let loadPromise = null;
let positionIndex = null;
let guideAliasIndex = null;

const normalize = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[’‘]/g, "'")
  .replace(/[^a-z0-9']+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

export const positionKey = (fen) => String(fen || '').split(' ').slice(0, 4).join(' ');

export async function loadOpenings() {
  if (OPENINGS.length) return OPENINGS;
  if (!loadPromise) {
    loadPromise = fetch(new URL('../data/openings.json', import.meta.url))
      .then((response) => {
        if (!response.ok) throw new Error(`Opening database failed to load (HTTP ${response.status})`);
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data.openings) || !data.openings.length) throw new Error('Opening database is empty');
        OPENINGS.push(...data.openings);
        META = data.meta || null;
        return OPENINGS;
      })
      .catch((error) => {
        loadPromise = null;
        throw error;
      });
  }
  return loadPromise;
}

export const isLoaded = () => OPENINGS.length > 0;
export const getMeta = () => META;

function buildGuideAliasIndex() {
  if (guideAliasIndex) return guideAliasIndex;
  guideAliasIndex = [];
  for (const guide of Object.values(GUIDES)) {
    guideAliasIndex.push({ key: normalize(guide.id), guide });
    guideAliasIndex.push({ key: normalize(guide.family), guide });
    for (const alias of guide.aliases) guideAliasIndex.push({ key: normalize(alias), guide });
  }
  return guideAliasIndex;
}

export function getGuide(value) {
  if (!value) return null;
  const key = normalize(value);
  const match = buildGuideAliasIndex().find((entry) => entry.key === key);
  if (match) return match.guide;
  return Object.values(GUIDES).find((guide) => normalize(guide.family).startsWith(key) || key.startsWith(normalize(guide.family))) || null;
}

export function resolveFamily(name) {
  const guide = getGuide(name);
  if (guide) return guide.family;
  return String(name || '').split(':')[0].trim();
}

export function searchOpenings(query = '', { limit = 80, eco = '', familyId = '', offset = 0 } = {}) {
  const needle = normalize(query);
  const ecoPrefix = String(eco || '').toUpperCase();
  const results = [];
  for (const opening of OPENINGS) {
    if (familyId && opening.familyId !== familyId) continue;
    if (ecoPrefix && !opening.eco.startsWith(ecoPrefix)) continue;
    if (needle) {
      const haystack = normalize(`${opening.name} ${opening.eco} ${opening.family}`);
      if (!haystack.includes(needle)) continue;
    }
    results.push(opening);
  }
  return { total: results.length, items: results.slice(offset, offset + limit) };
}

export function findOpeningByMoves(sanMoves = []) {
  if (!sanMoves.length) return null;
  let best = null;
  for (const opening of OPENINGS) {
    // Only lines that have actually been played can name the current game.
    if (opening.moves.length > sanMoves.length) continue;
    let matches = true;
    for (let i = 0; i < opening.moves.length; i += 1) {
      if (opening.moves[i] !== sanMoves[i]) { matches = false; break; }
    }
    if (!matches) continue;
    const complexity = (name) => (name.match(/[:,]/g) || []).length;
    if (!best
      || opening.moves.length > best.opening.moves.length
      || (opening.moves.length === best.opening.moves.length && complexity(opening.name) < complexity(best.opening.name))
      || (opening.moves.length === best.opening.moves.length && complexity(opening.name) === complexity(best.opening.name) && opening.name.length < best.opening.name.length)) {
      best = { opening, exact: opening.moves.length === sanMoves.length };
    }
  }
  return best;
}

export function buildPositionIndex() {
  if (positionIndex) return positionIndex;
  positionIndex = new Map();
  OPENINGS.forEach((opening, index) => {
    const chess = new Chess();
    const startKey = positionKey(chess.fen());
    if (!positionIndex.has(startKey)) positionIndex.set(startKey, []);
    positionIndex.get(startKey).push({ index, ply: 0 });
    for (let ply = 0; ply < opening.moves.length; ply += 1) {
      try { chess.move(opening.moves[ply]); } catch { break; }
      const key = positionKey(chess.fen());
      if (!positionIndex.has(key)) positionIndex.set(key, []);
      positionIndex.get(key).push({ index, ply: ply + 1 });
    }
  });
  return positionIndex;
}

export function findPositionMatches(fen, { limit = 120 } = {}) {
  const index = buildPositionIndex();
  const entries = index.get(positionKey(fen)) || [];
  const seen = new Set();
  const matches = [];
  for (const entry of entries) {
    if (seen.has(entry.index)) continue;
    seen.add(entry.index);
    const opening = OPENINGS[entry.index];
    if (!opening) continue;
    matches.push({ opening, ply: entry.ply });
    if (matches.length >= limit) break;
  }
  return matches;
}

export function nextMovesForLine(sanMoves = []) {
  const chess = new Chess();
  for (const san of sanMoves) {
    try { chess.move(san); } catch { return []; }
  }
  const entries = buildPositionIndex().get(positionKey(chess.fen())) || [];
  const moves = new Map();
  for (const entry of entries) {
    const opening = OPENINGS[entry.index];
    const san = opening?.moves?.[entry.ply];
    if (!san) continue;
    if (!moves.has(san)) moves.set(san, { san, count: 0, names: [] });
    const item = moves.get(san);
    item.count += 1;
    if (item.names.length < 3) item.names.push(opening.name);
  }
  return [...moves.values()].sort((a, b) => b.count - a.count || a.san.localeCompare(b.san));
}

export function familyList() {
  const counts = new Map();
  for (const opening of OPENINGS) {
    if (!opening.familyId) continue;
    counts.set(opening.familyId, (counts.get(opening.familyId) || 0) + 1);
  }
  return Object.values(GUIDES).map((guide) => ({
    id: guide.id,
    family: guide.family,
    eco: guide.eco,
    count: counts.get(guide.id) || 0,
    guide
  }));
}

export function getOpeningLines(familyId, { limit = 12, minMoves = 5 } = {}) {
  const seen = new Set();
  const lines = [];
  for (const opening of OPENINGS) {
    if (opening.familyId !== familyId) continue;
    if (opening.moves.length < minMoves) continue;
    const key = opening.moves.join(' ');
    if (seen.has(key)) continue;
    seen.add(key);
    lines.push(opening);
  }
  lines.sort((a, b) => a.moves.length - b.moves.length || a.name.localeCompare(b.name));
  return lines.slice(0, limit);
}

export function formatMoves(moves = []) {
  const parts = [];
  for (let i = 0; i < moves.length; i += 2) {
    const number = i / 2 + 1;
    parts.push(`${number}. ${moves[i]}${moves[i + 1] ? ` ${moves[i + 1]}` : ''}`);
  }
  return parts.join(' ');
}

export function lineLabel(opening) {
  if (!opening) return '';
  return opening.variation && opening.variation !== 'Main line'
    ? `${opening.family}: ${opening.variation}`
    : opening.name;
}

export function practiceKey(familyId, lineName, side) {
  return `${familyId}|${lineName}|${side}`;
}

export function getPracticeStats(app, familyId = null) {
  const bucket = app?.state?.training?.openings || {};
  const byId = bucket.byId || {};
  const entries = Object.entries(byId)
    .map(([key, value]) => ({ key, ...value }))
    .filter((entry) => !familyId || entry.familyId === familyId);
  const correct = entries.reduce((sum, entry) => sum + (entry.correct || 0), 0);
  const total = entries.reduce((sum, entry) => sum + (entry.total || 0), 0);
  const attempts = entries.reduce((sum, entry) => sum + (entry.attempts || 0), 0);
  return {
    attempts,
    correct,
    total,
    accuracy: total ? Math.round((correct / total) * 100) : null,
    entries: entries.sort((a, b) => String(b.lastAt || '').localeCompare(String(a.lastAt || '')))
  };
}

export function recordPractice(app, { familyId, family, lineName, side, correct, total, completed = true }) {
  if (!app?.state) return null;
  const bucket = app.state.training.openings;
  bucket.byId = bucket.byId || {};
  const key = practiceKey(familyId, lineName, side);
  const entry = bucket.byId[key] || {
    familyId, family, lineName, side, attempts: 0, correct: 0, total: 0, accuracy: 0, best: 0, lastAt: null
  };
  entry.attempts += 1;
  entry.correct += correct;
  entry.total += total;
  entry.accuracy = entry.total ? Math.round((entry.correct / entry.total) * 100) : 0;
  entry.best = Math.max(entry.best || 0, total ? Math.round((correct / total) * 100) : 0);
  entry.lastAt = new Date().toISOString();
  entry.family = family;
  entry.lineName = lineName;
  entry.side = side;
  bucket.byId[key] = entry;
  bucket.attempts = (bucket.attempts || 0) + 1;
  bucket.correct = (bucket.correct || 0) + correct;
  bucket.total = (bucket.total || 0) + total;
  if (completed && total > 0 && correct === total) bucket.solved = (bucket.solved || 0) + 1;
  app.save();
  app.touchActivity?.('openings');
  app.events?.emit('achievement:check', { source: 'openings' });
  return entry;
}
