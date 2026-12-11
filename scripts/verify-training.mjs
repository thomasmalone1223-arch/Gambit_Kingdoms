// Validate every training data file with chess.js.
// Run: node scripts/verify-training.mjs
import { Chess } from '../vendor/chess.js';
import { PUZZLES } from '../data/puzzles.js';
import { BLUNDERS } from '../data/blunders.js';
import { CALCULATIONS } from '../data/calculation.js';
import { ENDGAMES } from '../data/endgames.js';

let errors = 0;
const fail = (message) => { errors += 1; console.error('ERROR:', message); };
const uciMove = (uci) => {
  const move = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
  if (uci[4]) move.promotion = uci[4];
  return move;
};
const toUci = (move) => `${move.from}${move.to}${move.promotion || ''}`;

function replay(fen, uciLine, label) {
  let game;
  try { game = new Chess(fen); } catch (error) { fail(`${label}: invalid FEN (${error.message})`); return null; }
  const sans = [];
  for (const uci of uciLine) {
    let move;
    try { move = game.move(uciMove(uci)); } catch { move = null; }
    if (!move) { fail(`${label}: illegal move ${uci}`); return null; }
    sans.push(move.san);
  }
  return { game, sans };
}

// ---------------- puzzles ----------------
const ids = new Set();
const motifs = new Set();
for (const puzzle of PUZZLES) {
  if (ids.has(puzzle.id)) fail(`duplicate puzzle id ${puzzle.id}`);
  ids.add(puzzle.id);
  motifs.add(puzzle.motif);
  if (!['w', 'b'].includes(puzzle.side)) fail(`${puzzle.id}: bad side`);
  if (puzzle.fen.split(' ')[1] !== puzzle.side) fail(`${puzzle.id}: side does not match FEN`);
  if (!Number.isInteger(puzzle.difficulty) || puzzle.difficulty < 1 || puzzle.difficulty > 5) fail(`${puzzle.id}: bad difficulty`);
  if (!puzzle.solutionUci?.length) fail(`${puzzle.id}: no solution`);
  const result = replay(puzzle.fen, puzzle.solutionUci || [], puzzle.id);
  if (!result) continue;
  if (result.sans.join(' ') !== puzzle.solutionSan.join(' ')) fail(`${puzzle.id}: SAN line does not match UCI line`);
  if (puzzle.solutionUci.length % 2 !== 1) fail(`${puzzle.id}: solution must end with the solver's move`);
  if (result.game.isStalemate()) fail(`${puzzle.id}: solution ends in stalemate`);
}
if (PUZZLES.length < 40) fail(`only ${PUZZLES.length} puzzles; expected 40+`);
for (const motif of ['fork', 'pin', 'skewer', 'discoveredAttack', 'doubleAttack', 'mate', 'deflection', 'removingTheDefender', 'zwischenzug', 'sacrifice']) {
  if (!motifs.has(motif)) fail(`missing motif ${motif}`);
}

// ---------------- blunders ----------------
const blunderIds = new Set();
for (const item of BLUNDERS) {
  if (blunderIds.has(item.id)) fail(`duplicate blunder id ${item.id}`);
  blunderIds.add(item.id);
  if (!['square', 'choice'].includes(item.type)) fail(`${item.id}: bad type`);
  const result = replay(item.fen, item.solutionUci || [], item.id);
  if (!result) continue;
  if (result.sans.join(' ') !== item.solutionSan.join(' ')) fail(`${item.id}: SAN line does not match UCI line`);
  if (item.type === 'square') {
    if (!item.answerSquare) fail(`${item.id}: missing answer square`);
    const initial = new Chess(item.fen);
    const piece = initial.get(item.answerSquare);
    if (!piece) fail(`${item.id}: answer square ${item.answerSquare} is empty`);
    else if (piece.color === item.side) fail(`${item.id}: answer square has the solver's own piece`);
  } else {
    if (!item.options?.length) fail(`${item.id}: no options`);
    const game = new Chess(item.fen);
    const legal = new Set(game.moves({ verbose: true }).map(toUci));
    if (!legal.has(item.correctUci)) fail(`${item.id}: correct option is not legal`);
    for (const option of item.options || []) {
      if (!legal.has(option.uci)) fail(`${item.id}: option ${option.uci} is not legal`);
      if (option.san !== new Chess(item.fen).move(uciMove(option.uci))?.san) fail(`${item.id}: option SAN mismatch ${option.san}`);
    }
    if (!item.options.some((option) => option.uci === item.correctUci)) fail(`${item.id}: correct option missing`);
  }
}
if (BLUNDERS.length < 8) fail(`only ${BLUNDERS.length} blunder exercises; expected 8+`);

// ---------------- calculation ----------------
for (const item of CALCULATIONS) {
  const result = replay(item.fen, item.solutionUci || [], item.id);
  if (!result) continue;
  if (result.sans.join(' ') !== item.solutionSan.join(' ')) fail(`${item.id}: SAN line does not match UCI line`);
  if (item.side !== item.fen.split(' ')[1]) fail(`${item.id}: side does not match FEN`);
}
if (CALCULATIONS.length < 8) fail(`only ${CALCULATIONS.length} calculation positions; expected 8+`);

// ---------------- endgames ----------------
const endgameIds = new Set();
for (const drill of ENDGAMES) {
  if (endgameIds.has(drill.id)) fail(`duplicate endgame id ${drill.id}`);
  endgameIds.add(drill.id);
  let game;
  try { game = new Chess(drill.fen); } catch (error) { fail(`${drill.id}: invalid FEN (${error.message})`); continue; }
  if (!['w', 'b'].includes(drill.playerColor)) fail(`${drill.id}: bad player colour`);
  if (!['win', 'draw', 'promote'].includes(drill.goal)) fail(`${drill.id}: bad goal`);
  if (!Number.isInteger(drill.maxMoves) || drill.maxMoves < 1) fail(`${drill.id}: bad move limit`);
  const kings = game.board().flat().filter((p) => p?.type === 'k');
  if (kings.length !== 2) fail(`${drill.id}: expected two kings`);
  if (game.isCheckmate() || game.isStalemate()) fail(`${drill.id}: drill starts in a finished position`);
}
if (ENDGAMES.length < 10) fail(`only ${ENDGAMES.length} endgame drills; expected 10+`);

console.log(`Puzzles: ${PUZZLES.length} (${motifs.size} motifs)`);
console.log(`Blunder exercises: ${BLUNDERS.length}`);
console.log(`Calculation positions: ${CALCULATIONS.length}`);
console.log(`Endgame drills: ${ENDGAMES.length}`);
if (errors) {
  console.error(`\n${errors} validation error(s).`);
  process.exit(1);
}
console.log('All training data is legal and consistent.');
