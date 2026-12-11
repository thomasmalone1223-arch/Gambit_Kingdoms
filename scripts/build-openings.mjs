// Build data/openings.json from the lichess-org/chess-openings TSV files.
//
// Source: https://github.com/lichess-org/chess-openings
// Licence: CC0 1.0 Universal (public domain dedication). See data/OPENINGS-SOURCE.md.
//
// Usage: npm run build:openings
// The script validates every PGN line with chess.js and also validates every
// curated guide line in data/openings-guides.js. It fails loudly on bad data.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Chess } from 'chess.js';
import { GUIDES } from '../data/openings-guides.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['a', 'b', 'c', 'd', 'e'];

const normalize = (value) => String(value)
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[’‘]/g, "'")
  .replace(/[^a-z0-9']+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const aliasIndex = [];
for (const guide of Object.values(GUIDES)) {
  for (const alias of guide.aliases) {
    aliasIndex.push({ alias: normalize(alias), guide });
  }
}
aliasIndex.sort((a, b) => b.alias.length - a.alias.length);

function resolveGuide(name) {
  const normalized = normalize(name);
  for (const entry of aliasIndex) {
    if (normalized === entry.alias || normalized.startsWith(entry.alias + ' ')) {
      return entry.guide;
    }
  }
  return null;
}

function tokenizePgn(pgn) {
  return String(pgn)
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\d+\.(\.\.)?/g, ' ')
    .replace(/\$\d+/g, ' ')
    .replace(/\b(1-0|0-1|1\/2-1\/2|\*)\b/g, ' ')
    .split(/\s+/)
    .map((token) => token.replace(/[!?]+$/g, '').trim())
    .filter(Boolean);
}

function applyLine(moves, label) {
  const chess = new Chess();
  const verbose = [];
  for (const san of moves) {
    try {
      const move = chess.move(san);
      if (!move) throw new Error('null move');
      verbose.push(move);
    } catch (error) {
      throw new Error(`${label}: illegal move "${san}" after ${chess.history().join(' ') || 'start'} (${error.message})`);
    }
  }
  return { chess, verbose };
}

function validateGuides() {
  const problems = [];
  const expected = [
    "Italian Game", "Ruy Lopez", "Sicilian Defence", "French Defence", "Caro-Kann Defence",
    "Queen's Gambit", "King's Indian Defence", "London System", "English Opening",
    "Scandinavian Defence", "Pirc Defence", "Dutch Defence", "Slav Defence",
    "King's Gambit", "Vienna Game", "Scotch Game", "Catalan Opening"
  ];
  const families = new Set(Object.values(GUIDES).map((guide) => guide.family));
  for (const family of expected) {
    if (!families.has(family)) problems.push(`Missing guide family: ${family}`);
  }
  for (const guide of Object.values(GUIDES)) {
    if (!guide.mainLine?.length) problems.push(`${guide.family}: no main line`);
    else {
      try { applyLine(guide.mainLine, `${guide.family} main line`); }
      catch (error) { problems.push(error.message); }
    }
    for (const variation of guide.variations || []) {
      try { applyLine(variation.moves, `${guide.family} / ${variation.name}`); }
      catch (error) { problems.push(error.message); }
    }
  }
  return problems;
}

async function main() {
  const rows = [];
  for (const file of FILES) {
    const text = await readFile(join(ROOT, 'data', `raw-${file}.tsv`), 'utf8');
    const lines = text.split(/\r?\n/).filter(Boolean);
    const header = lines.shift();
    if (!header?.startsWith('eco\tname\tpgn')) throw new Error(`Unexpected header in raw-${file}.tsv`);
    for (const line of lines) {
      const [eco, name, pgn] = line.split('\t');
      if (!eco || !name || !pgn) continue;
      rows.push({ eco, name, pgn });
    }
  }

  const openings = [];
  const failures = [];
  const familyCounts = new Map();

  for (const row of rows) {
    const tokens = tokenizePgn(row.pgn);
    if (!tokens.length) { failures.push(`${row.name}: empty PGN`); continue; }
    let result;
    try {
      result = applyLine(tokens, `${row.eco} ${row.name}`);
    } catch (error) {
      failures.push(error.message);
      continue;
    }
    const { chess, verbose } = result;
    const guide = resolveGuide(row.name);
    const nameParts = row.name.split(':');
    const rootName = nameParts[0].trim();
    const variation = nameParts.slice(1).join(':').trim() || 'Main line';
    const family = guide ? guide.family : rootName;
    const familyId = guide ? guide.id : null;
    const sanMoves = verbose.map((move) => move.san);
    const uciMoves = verbose.map((move) => `${move.from}${move.to}${move.promotion || ''}`);
    openings.push({
      eco: row.eco,
      name: row.name,
      variation,
      family,
      familyId,
      pgn: row.pgn,
      moves: sanMoves,
      uci: uciMoves,
      fen: chess.fen()
    });
    familyCounts.set(family, (familyCounts.get(family) || 0) + 1);
  }

  const guideProblems = validateGuides();
  if (failures.length) {
    console.error(`\n${failures.length} invalid opening line(s):`);
    failures.slice(0, 25).forEach((failure) => console.error('  - ' + failure));
    if (failures.length > 25) console.error(`  ...and ${failures.length - 25} more`);
  }
  if (guideProblems.length) {
    console.error(`\n${guideProblems.length} invalid guide line(s):`);
    guideProblems.forEach((problem) => console.error('  - ' + problem));
  }
  if (failures.length || guideProblems.length) {
    process.exitCode = 1;
    return;
  }

  openings.sort((a, b) => a.eco.localeCompare(b.eco) || a.name.localeCompare(b.name));
  const guideCoverage = Object.values(GUIDES).map((guide) => ({
    id: guide.id,
    family: guide.family,
    eco: guide.eco,
    lines: familyCounts.get(guide.family) || 0
  }));

  const output = {
    meta: {
      source: 'lichess-org/chess-openings',
      sourceUrl: 'https://github.com/lichess-org/chess-openings',
      licence: 'CC0 1.0 Universal (public domain dedication)',
      licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      generatedAt: new Date().toISOString(),
      total: openings.length,
      rawRows: rows.length,
      guideCount: Object.keys(GUIDES).length,
      note: 'Opening names and move sequences only. No popularity or win-rate data is included.'
    },
    guideCoverage,
    openings
  };

  await writeFile(join(ROOT, 'data', 'openings.json'), JSON.stringify(output));
  console.log(`Wrote data/openings.json with ${openings.length} validated openings.`);
  console.log(`Guides: ${Object.keys(GUIDES).length}. Guide coverage:`);
  for (const item of guideCoverage) console.log(`  ${item.family.padEnd(24)} ${String(item.lines).padStart(4)} lines`);
  console.log('All PGN lines and guide lines are legal.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
