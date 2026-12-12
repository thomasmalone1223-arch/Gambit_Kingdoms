// Small shared helpers. No dependencies.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sum = (list, fn = (x) => x) => list.reduce((a, b) => a + fn(b), 0);
export const avg = (list, fn = (x) => x) => (list.length ? sum(list, fn) / list.length : 0);
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function debounce(fn, wait = 200) {
  let timer;
  const wrapped = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(timer);
  return wrapped;
}

export function throttle(fn, wait = 100) {
  let last = 0;
  let timer = null;
  return (...args) => {
    const now = Date.now();
    if (now - last >= wait) { last = now; fn(...args); }
    else if (!timer) {
      timer = setTimeout(() => { timer = null; last = Date.now(); fn(...args); }, wait - (now - last));
    }
  };
}

export const fmtNumber = (n, digits = 0) =>
  Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits }) : '—';

export const fmtPercent = (value, digits = 0) => (Number.isFinite(value) ? `${fmtNumber(value, digits)}%` : '—');

// Full chess moves from a ply count. One full move is two plies.
export function fullMoves(plies) {
  const value = Number(plies);
  return Number.isFinite(value) && value > 0 ? Math.ceil(value / 2) : 0;
}

// Human label for a ply count: "1 move", "42 moves" or "— moves".
export function movesLabel(plies) {
  const count = fullMoves(plies);
  return `${count || '—'} move${count === 1 ? '' : 's'}`;
}

export function fmtDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const totalSeconds = Math.round(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s.toString().padStart(2, '0')}s`;
  return `${s}s`;
}

export function fmtClock(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
}

export function fmtDate(input, withTime = false) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  const opts = { day: 'numeric', month: 'short', year: 'numeric' };
  if (withTime) { opts.hour = '2-digit'; opts.minute = '2-digit'; }
  return date.toLocaleDateString('en-GB', opts);
}

export function timeAgo(input) {
  const date = input instanceof Date ? input : new Date(input);
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (!Number.isFinite(seconds)) return '—';
  if (seconds < 45) return 'just now';
  if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} h ago`;
  if (seconds < 604800) return `${Math.round(seconds / 86400)} d ago`;
  return fmtDate(date);
}

export function downloadFile(filename, content, type = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = el('a', { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function pickTextFile(accept = '.pgn,.txt,application/x-chess-pgn') {
  return new Promise((resolve, reject) => {
    const input = el('input', { type: 'file', accept, style: { display: 'none' } });
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return reject(new Error('No file chosen'));
      try { resolve({ name: file.name, text: await file.text() }); }
      catch (error) { reject(error); }
    });
    document.body.append(input);
    input.click();
  });
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = el('textarea', { style: { position: 'fixed', top: '-1000px' }, text });
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

// ---------------- chess helpers ----------------
export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];
export const PIECE_NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export const PIECE_VALUES = { p: 1, n: 3, b: 3.1, r: 5, q: 9, k: 0 };
export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function squareToXY(square) {
  return { x: FILES.indexOf(square[0]), y: 8 - Number(square[1]) };
}
export function xyToSquare(x, y) {
  if (x < 0 || x > 7 || y < 0 || y > 7) return null;
  return `${FILES[x]}${RANKS[7 - y]}`;
}
export function squareName(square) {
  if (!square || square.length < 2) return '';
  return `${square[0]}${square[1]}`;
}
export function squareColor(square) {
  const x = FILES.indexOf(square[0]);
  const y = Number(square[1]);
  return (x + y) % 2 === 0 ? 'dark' : 'light';
}

export function parseFenBoard(fen) {
  const rows = (fen || START_FEN).split(' ')[0].split('/');
  const board = {};
  rows.forEach((row, rowIndex) => {
    let fileIndex = 0;
    for (const char of row) {
      if (/\d/.test(char)) fileIndex += Number(char);
      else {
        const square = `${FILES[fileIndex]}${8 - rowIndex}`;
        board[square] = { color: char === char.toUpperCase() ? 'w' : 'b', type: char.toLowerCase() };
        fileIndex += 1;
      }
    }
  });
  return board;
}

export function fenTurn(fen) {
  return (fen || '').split(' ')[1] === 'b' ? 'b' : 'w';
}

export function turnName(color) { return color === 'w' ? 'White' : color === 'b' ? 'Black' : 'Neither side'; }
export function opposite(color) { return color === 'w' ? 'b' : 'w'; }

export function materialCount(board) {
  const counts = { w: 0, b: 0 };
  for (const piece of Object.values(board)) {
    if (piece.type !== 'k') counts[piece.color] += PIECE_VALUES[piece.type] || 0;
  }
  return counts;
}

export function phaseOf(game) {
  // Honest, simple heuristic: determine phase from material and move number.
  const board = game.board().flat().filter(Boolean);
  let nonPawn = 0;
  for (const p of board) if (p.type !== 'p' && p.type !== 'k') nonPawn += 1;
  const queens = board.filter((p) => p.type === 'q').length;
  const ply = typeof game.history === 'function' ? game.history().length : 0;
  if (nonPawn <= 4 || (queens === 0 && nonPawn <= 8) || ply >= 90) return 'endgame';
  if (ply < 20 && queens === 2) return 'opening';
  return 'middlegame';
}

export function isLightSquare(square) {
  return squareColor(square) === 'light';
}

// Convert a UCI move string like "e2e4" / "e7e8q" to { from, to, promotion }
export function parseUci(uci = '') {
  if (!uci || uci.length < 4) return null;
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined };
}

// Format a centipawn score from White's point of view.
export function formatEval(cp, mate = null) {
  if (mate !== null && mate !== undefined) return `M${Math.abs(mate)}`;
  if (!Number.isFinite(cp)) return '—';
  const pawns = cp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(2)}`;
}

export function fenPieceAt(board, square) {
  return board[square] || null;
}
