// Project integrity check: JS syntax, chess data legality, required assets.
import { execFileSync } from 'node:child_process';
import { readFile, access } from 'node:fs/promises';
import { readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Chess } from '../vendor/chess.js';

const root = resolve(new URL('..', import.meta.url).pathname);
const problems = [];
const checks = [];
let plyCount = 0;

async function collect(dir, out = []) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await collect(path, out);
    else if (entry.name.endsWith('.js') || entry.name.endsWith('.mjs')) out.push(path);
  }
  return out;
}

function legalLine(startFen, sans) {
  const chess = startFen ? new Chess(startFen) : new Chess();
  for (const san of sans) {
    chess.move(san);
    plyCount += 1;
  }
  return chess;
}

const jsFiles = [...await collect(join(root, 'js')), ...await collect(join(root, 'data')), join(root, 'sw.js'), join(root, 'server.mjs')];
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    problems.push(`Syntax error: ${file.replace(root, '')}\n${error.stderr?.toString() || ''}`);
  }
}
checks.push(`${jsFiles.length} JavaScript files parse`);

// Tactics, endgames, calculation and blunder data.
const { PUZZLES } = await import('../data/puzzles.js');
for (const puzzle of PUZZLES) {
  try {
    // The FEN is already the position after the opponent's setup move.
    new Chess(puzzle.fen);
    if (!puzzle.solutionUci?.length) throw new Error('empty solution');
    const game = new Chess(puzzle.fen);
    for (const uci of puzzle.solutionUci) {
      game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      plyCount += 1;
    }
  } catch (error) {
    problems.push(`Tactic ${puzzle.id}: ${error.message}`);
  }
}
checks.push(`${PUZZLES.length} tactics verified`);

for (const [name, module, key] of [
  ['endgames', '../data/endgames.js', 'ENDGAMES'],
  ['calculation', '../data/calculation.js', 'CALCULATIONS'],
  ['blunders', '../data/blunders.js', 'BLUNDERS']
]) {
  const imported = await import(module);
  const list = imported[key] || [];
  for (const item of list) {
    try {
      const fen = item.fen || item.startFen;
      if (fen) new Chess(fen);
      if (Array.isArray(item.solutionSan) && item.solutionSan.length) legalLine(fen, item.solutionSan);
      if (item.answerSquare && fen) {
        const board = new Chess(fen).get(item.answerSquare);
        if (!board) throw new Error(`answer square ${item.answerSquare} is empty`);
      }
    } catch (error) {
      problems.push(`${name} ${item.id || item.title || '?'}: ${error.message}`);
    }
  }
  checks.push(`${list.length} ${name} positions/data entries checked`);
}

// Library: FEN diagrams, SAN lines, and full PGNs.
const library = await import('../data/library.js');
let libraryLines = 0;
for (const lesson of library.LESSONS) {
  try {
    if (lesson.diagram?.fen) new Chess(lesson.diagram.fen);
    if (lesson.line?.moves?.length) {
      legalLine(lesson.line.startFen, lesson.line.moves.map((move) => move.san));
      libraryLines += 1;
    }
    if (lesson.game?.pgn) {
      const game = new Chess();
      game.loadPgn(lesson.game.pgn);
      if (!game.history().length) throw new Error('PGN has no moves');
      plyCount += game.history().length;
      libraryLines += 1;
    }
  } catch (error) {
    problems.push(`Library ${lesson.id}: ${error.message}`);
  }
}
checks.push(`${library.LESSONS.length} lessons, ${libraryLines} playable lines/games verified`);

// The filter must find a sensible name for a game, never a line longer than the game.
const openingsModule = await import('../js/openings.js');
const { OPENINGS } = openingsModule;
const openingSample = JSON.parse(await readFile(join(root, 'data/openings.json'), 'utf8'));
OPENINGS.push(...openingSample.openings);
const fakeOpenings = [
  { san: ['e4'], expectedLength: 1 },
  { san: ['e4', 'e5', 'Nf3'], expectedLength: 3 }
];
for (const test of fakeOpenings) {
  const match = openingsModule.findOpeningByMoves(test.san);
  if (!match || match.opening.moves.length > test.san.length) {
    problems.push(`Opening prefix match failed for ${test.san.join(' ')}`);
  }
}
checks.push('opening prefix matching stays within the played line');

// Opening database: sample the full set for legal lines and structure.
const openings = JSON.parse(await readFile(join(root, 'data/openings.json'), 'utf8'));
for (let i = 0; i < openings.openings.length; i += 1) {
  const opening = openings.openings[i];
  if (!opening.name || !opening.eco || !opening.pgn || !Array.isArray(opening.moves)) {
    problems.push(`Opening ${i} has missing fields`);
    continue;
  }
  if (i % 13 === 0) {
    try {
      legalLine(null, opening.moves);
    } catch (error) {
      problems.push(`Opening ${opening.name}: ${error.message}`);
    }
  }
}
checks.push(`${openings.openings.length} opening lines present (legal sample checked)`);

for (const required of [
  'index.html', 'css/app.css', 'js/main.js', 'vendor/chess.js',
  'engine/stockfish-19-lite-single.wasm', 'assets/pieces/cburnett/wK.svg',
  'data/openings.json', 'sw.js'
]) {
  try { await access(join(root, required)); }
  catch { problems.push(`Missing required file: ${required}`); }
}
checks.push('required shell, engine and data files exist');

console.log('GAMBIT Chess Academy checks');
for (const line of checks) console.log(`  ok  ${line}`);
console.log(`  ok  ${plyCount} legal plies replayed`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s):`);
  for (const problem of problems.slice(0, 25)) console.error(`  - ${problem}`);
  if (problems.length > 25) console.error(`  ... and ${problems.length - 25} more`);
  process.exit(1);
}
console.log('\nAll checks passed.');
