// Stockfish 19 (lite, single-threaded WASM) + fallback engine service.
// The UI never freezes: all search runs in Web Workers.

const ENGINE_URL = new URL('../engine/stockfish-19-lite-single.js', import.meta.url);
const FALLBACK_URL = new URL('./fallback-worker.js', import.meta.url);

export const LEVELS = [
  { id: 'beginner', name: 'Beginner', elo: 400, skill: 0, depth: 2, movetime: 200, multiPV: 8, temp: 420, window: 520, limitStrength: false, desc: 'Learns the pieces with you' },
  { id: 'easy', name: 'Easy', elo: 600, skill: 0, depth: 3, movetime: 250, multiPV: 7, temp: 340, window: 430, limitStrength: false, desc: 'Makes simple plans' },
  { id: 'casual', name: 'Casual', elo: 800, skill: 1, depth: 4, movetime: 300, multiPV: 6, temp: 260, window: 360, limitStrength: false, desc: 'Punishes loose pieces' },
  { id: 'intermediate', name: 'Intermediate', elo: 1000, skill: 3, depth: 6, movetime: 400, multiPV: 5, temp: 190, window: 290, limitStrength: false, desc: 'Sees short tactics' },
  { id: 'club', name: 'Club Player', elo: 1200, skill: 5, depth: 8, movetime: 500, multiPV: 4, temp: 140, window: 230, limitStrength: false, desc: 'Solid club level' },
  { id: 'advanced', name: 'Advanced', elo: 1400, skill: 7, depth: 9, movetime: 650, multiPV: 3, temp: 90, window: 160, limitStrength: true, desc: 'Plans and tactics' },
  { id: 'strong', name: 'Strong', elo: 1600, skill: 9, depth: 10, movetime: 800, multiPV: 2, temp: 55, window: 120, limitStrength: true, desc: 'Strong club player' },
  { id: 'expert', name: 'Expert', elo: 1800, skill: 11, depth: 11, movetime: 1000, multiPV: 2, temp: 30, window: 90, limitStrength: true, desc: 'Deep calculation' },
  { id: 'master', name: 'Master', elo: 2000, skill: 14, depth: 12, movetime: 1300, multiPV: 1, temp: 0, window: 0, limitStrength: true, desc: 'Master strength' },
  { id: 'grandmaster', name: 'Grandmaster', elo: 2400, skill: 20, depth: 16, movetime: 2200, multiPV: 1, temp: 0, window: 0, limitStrength: false, desc: 'Full engine power' }
];

export const getLevel = (id) => LEVELS.find((level) => level.id === id) || LEVELS[2];

const MATE = 100000;

function uciScore(line, turn) {
  const sign = turn === 'b' ? -1 : 1;
  return {
    ...line,
    scoreWhite: line.mate !== null && line.mate !== undefined ? sign * (MATE - Math.abs(line.mate)) * Math.sign(line.mate) : sign * (line.cp ?? 0),
    mateWhite: line.mate !== null && line.mate !== undefined ? (turn === 'b' ? -line.mate : line.mate) : null
  };
}

class UciEngine {
  constructor({ url = ENGINE_URL, name = 'Stockfish 19' } = {}) {
    this.url = url;
    this.name = name;
    this.worker = null;
    this.status = 'idle';
    this.queue = Promise.resolve();
    this.active = null;
    this.buffer = [];
    this.ready = false;
  }

  async init(timeout = 20000) {
    if (this.ready) return true;
    if (this.worker) this.dispose();
    this.worker = new Worker(this.url);
    this.worker.onerror = (event) => {
      this.fail(event?.message || 'Engine worker failed');
    };
    await this.waitFor((line) => line === 'uciok', () => this.post('uci'), timeout, 'uci');
    await this.waitFor((line) => line === 'readyok', () => this.post('isready'), timeout, 'ready');
    this.post('setoption name Ponder value false');
    this.post('setoption name Hash value 32');
    this.post('setoption name Threads value 1');
    this.ready = true;
    this.status = 'ready';
    return true;
  }

  fail(message) {
    this.status = 'error';
    this.error = message;
    if (this.active) {
      this.active.reject?.(new Error(message));
      this.active = null;
    }
    this.ready = false;
  }

  waitFor(predicate, starter, timeout, label) {
    return new Promise((resolve, reject) => {
      let done = false;
      const cleanup = () => {
        clearTimeout(timer);
        this.worker?.removeEventListener('message', onMessage);
        this.worker?.removeEventListener('error', onError);
      };
      const finish = (fn, value) => {
        if (done) return;
        done = true;
        cleanup();
        fn(value);
      };
      const onMessage = (event) => {
        const line = typeof event.data === 'string' ? event.data : String(event.data ?? '');
        if (predicate(line)) finish(resolve, line);
      };
      const onError = (event) => finish(reject, new Error(`${label} failed: ${event?.message || 'worker error'}`));
      const timer = setTimeout(() => finish(reject, new Error(`${label} timed out`)), timeout);
      this.worker.addEventListener('message', onMessage);
      this.worker.addEventListener('error', onError);
      try { starter(); } catch (error) { finish(reject, error); }
    });
  }

  post(cmd) {
    try { this.worker?.postMessage(cmd); } catch (error) { this.fail(error.message); }
  }

  configure({ multiPV = 1, skill = 20, limitStrength = false, elo = null }) {
    this.post('setoption name MultiPV value ' + multiPV);
    this.post('setoption name Skill Level value ' + skill);
    this.post('setoption name UCI_LimitStrength value ' + (limitStrength ? 'true' : 'false'));
    if (limitStrength && Number.isFinite(elo)) this.post('setoption name UCI_Elo value ' + Math.round(Math.max(1320, Math.min(3190, elo))));
  }

  analyse({ fen, depth = 12, movetime = 900, multiPV = 1, skill = 20, limitStrength = false, elo = null, onInfo }) {
    this.queue = this.queue.catch(() => {}).then(() => this.run({ fen, depth, movetime, multiPV, skill, limitStrength, elo, onInfo }));
    return this.queue;
  }

  run({ fen, depth, movetime, multiPV, skill, limitStrength, elo, onInfo }) {
    return new Promise((resolve, reject) => {
      if (!this.worker || !this.ready) return reject(new Error('Engine is not ready'));
      const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
      const lines = new Map();
      let lastInfo = null;
      let finished = false;
      const timeout = setTimeout(() => {
        this.post('stop');
        settle();
      }, Math.max(4000, movetime + 9000));

      const cleanup = () => {
        clearTimeout(timeout);
        this.worker?.removeEventListener('message', onMessage);
        this.active = null;
      };

      const settle = () => {
        if (finished) return;
        finished = true;
        cleanup();
        const pvLines = [...lines.values()].sort((a, b) => a.multipv - b.multipv);
        const best = pvLines[0];
        if (!best?.bestMove && !lastInfo?.bestMove) {
          reject(new Error('Engine returned no move'));
          return;
        }
        resolve({
          bestMove: best?.bestMove || lastInfo?.bestMove,
          ponder: best?.ponder,
          depth: Math.max(...pvLines.map((l) => l.depth), 0),
          lines: pvLines.map((line) => uciScore({ ...line, scoreMove: line.mate != null ? (MATE - Math.abs(line.mate)) * Math.sign(line.mate) : line.cp ?? 0 }, line.turn)),
          scoreWhite: pvLines[0] ? uciScore(pvLines[0], turn).scoreWhite : 0,
          mateWhite: pvLines[0] ? uciScore(pvLines[0], turn).mateWhite : null,
          bestLine: pvLines[0],
          raw: lastInfo
        });
      };

      const onMessage = (event) => {
        const line = typeof event.data === 'string' ? event.data : String(event.data ?? '');
        if (line.startsWith('bestmove')) {
          const parts = line.split(/\s+/);
          const bestMove = parts[1];
          if (bestMove && bestMove !== '(none)') {
            const entry = lines.get(1) || (lastInfo ? { ...lastInfo } : { multipv: 1, pv: [bestMove] });
            entry.bestMove = bestMove;
            entry.ponder = parts[3];
            lines.set(1, entry);
          }
          settle();
          return;
        }
        if (!line.startsWith('info ') || !line.includes(' pv ')) return;
        const parsed = parseInfo(line);
        if (!parsed) return;
        parsed.turn = turn;
        parsed.depth = parsed.depth || 0;
        parsed.multipv = parsed.multipv || 1;
        const existing = lines.get(parsed.multipv);
        if (!existing || parsed.depth >= existing.depth) lines.set(parsed.multipv, parsed);
        lastInfo = parsed;
        onInfo?.(uciScore(parsed, turn));
      };

      this.active = { reject, stop: () => { this.post('stop'); setTimeout(settle, 120); } };
      this.worker.addEventListener('message', onMessage);
      this.configure({ multiPV, skill, limitStrength, elo });
      this.post(`position fen ${fen}`);
      this.post(`go depth ${depth} movetime ${movetime}`);
    });
  }

  stop() {
    if (this.active) this.active.stop();
  }

  newGame() {
    this.post('ucinewgame');
    this.post('isready');
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
  }
}

function parseInfo(line) {
  const tokens = line.split(/\s+/);
  const info = { multipv: 1, depth: 0, cp: null, mate: null, pv: [] };
  for (let i = 1; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token === 'depth') info.depth = Number(tokens[++i]);
    else if (token === 'multipv') info.multipv = Number(tokens[++i]);
    else if (token === 'score') {
      const kind = tokens[++i];
      const value = Number(tokens[++i]);
      if (kind === 'cp') info.cp = value;
      else if (kind === 'mate') info.mate = value;
    } else if (token === 'pv') {
      info.pv = tokens.slice(i + 1);
      break;
    }
  }
  if (!info.pv.length) return null;
  return info;
}

// Fallback worker talks a tiny custom protocol and uses chess.js + a small negamax search.
class FallbackEngine {
  constructor() {
    this.name = 'Built-in fallback engine';
    this.worker = null;
    this.ready = false;
    this.queue = Promise.resolve();
  }

  async init() {
    if (this.worker) this.dispose();
    this.worker = new Worker(FALLBACK_URL, { type: 'module' });
    this.ready = true;
    return true;
  }

  analyse({ fen, depth = 3, movetime = 1200, multiPV = 3, onInfo }) {
    this.queue = this.queue.catch(() => {}).then(() => new Promise((resolve, reject) => {
      if (!this.worker) return reject(new Error('Fallback engine is not ready'));
      const id = Math.random().toString(36).slice(2);
      let settled = false;
      const timer = setTimeout(() => finishReject(new Error('Fallback engine timed out')), Math.max(3000, movetime + 6000));
      const cleanup = () => {
        clearTimeout(timer);
        this.worker.removeEventListener('message', onMessage);
        this.worker.removeEventListener('error', onError);
      };
      const finishReject = (error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(error);
      };
      const onError = (event) => finishReject(new Error(event?.message || 'Fallback engine failed'));
      const onMessage = (event) => {
        const data = event.data || {};
        if (data.id !== id) return;
        if (data.type === 'info') {
          const line = { multipv: data.multipv || 1, depth: data.depth || 1, cp: data.cp, mate: null, pv: data.pv || [], turn: fen.split(' ')[1] === 'b' ? 'b' : 'w', scoreMove: data.cp ?? 0 };
          onInfo?.(line);
        } else if (data.type === 'result') {
          if (settled) return;
          settled = true;
          cleanup();
          const lines = (data.lines || []).map((line, index) => ({
            multipv: index + 1,
            depth: line.depth || depth,
            cp: line.cp,
            mate: line.mate ?? null,
            pv: line.pv,
            turn: fen.split(' ')[1] === 'b' ? 'b' : 'w',
            bestMove: line.pv?.[0],
            scoreMove: line.mate != null ? (MATE - Math.abs(line.mate)) * Math.sign(line.mate) : line.cp
          }));
          const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
          const scored = lines[0] ? uciScore(lines[0], turn) : null;
          resolve({ bestMove: data.bestMove, depth, lines, scoreWhite: scored?.scoreWhite ?? 0, mateWhite: scored?.mateWhite ?? null, bestLine: lines[0] });
        }
      };
      this.worker.addEventListener('message', onMessage);
      this.worker.addEventListener('error', onError);
      this.worker.postMessage({ id, fen, depth, movetime, multiPV });
    }));
    return this.queue;
  }

  stop() { this.dispose(); this.init().catch(() => {}); }
  newGame() {}
  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
  }
}

export class EngineService {
  constructor({ onStatus } = {}) {
    this.onStatus = onStatus;
    this.playEngine = new UciEngine();
    this.analysisEngine = new UciEngine();
    this.fallbackPlay = null;
    this.fallbackAnalysis = null;
    this.status = { state: 'idle', name: 'Stockfish 19', detail: 'Not started', engine: null };
    this.initPromise = null;
    this.analysisInitPromise = null;
    this.usingFallback = false;
  }

  setStatus(state, detail) {
    this.status = { ...this.status, state, detail, engine: state === 'fallback' ? 'fallback' : 'stockfish' };
    this.onStatus?.(this.status);
  }

  async init() {
    if (this.initPromise) return this.initPromise;
    this.setStatus('loading', 'Starting Stockfish…');
    this.initPromise = (async () => {
      try {
        await this.playEngine.init(18000);
        this.setStatus('ready', 'Stockfish 19 ready');
        return this.status;
      } catch (error) {
        console.warn('Stockfish failed to start:', error);
        this.playEngine.dispose();
        try {
          this.fallbackPlay = new FallbackEngine();
          await this.fallbackPlay.init();
          this.usingFallback = true;
          this.setStatus('fallback', 'Built-in engine (limited strength)');
        } catch (fallbackError) {
          this.setStatus('error', 'Engine unavailable');
        }
        return this.status;
      }
    })();
    return this.initPromise;
  }

  async initAnalysis() {
    if (this.analysisInitPromise) return this.analysisInitPromise;
    this.analysisInitPromise = (async () => {
      await this.init();
      if (this.usingFallback || this.playEngine.status !== 'ready') {
        this.fallbackAnalysis = this.fallbackAnalysis || new FallbackEngine();
        await this.fallbackAnalysis.init();
        return this.fallbackAnalysis;
      }
      try {
        await this.analysisEngine.init(18000);
        return this.analysisEngine;
      } catch (error) {
        console.warn('Analysis engine failed:', error);
        this.analysisEngine.dispose();
        this.fallbackAnalysis = this.fallbackAnalysis || new FallbackEngine();
        await this.fallbackAnalysis.init();
        return this.fallbackAnalysis;
      }
    })();
    return this.analysisInitPromise;
  }

  async analyse(fen, { depth = 12, movetime = 900, multiPV = 1, onInfo } = {}) {
    const engine = await this.initAnalysis();
    if (engine instanceof FallbackEngine) {
      const fd = this.usingFallback ? 3 : 2;
      return engine.analyse({ fen, depth: Math.min(depth, fd + 1), movetime: Math.min(movetime, 1800), multiPV, onInfo });
    }
    return engine.analyse({ fen, depth, movetime, multiPV, skill: 20, limitStrength: false, onInfo });
  }

  async quickEval(fen, { depth = 10, movetime = 800, multiPV = 1 } = {}) {
    try {
      return await this.analyse(fen, { depth, movetime, multiPV });
    } catch (error) {
      console.warn('Quick eval failed', error);
      return null;
    }
  }

  async pickMove(fen, levelId = 'casual', { onInfo } = {}) {
    const level = getLevel(levelId);
    await this.init();
    if (this.usingFallback || !this.playEngine.ready) {
      if (!this.fallbackPlay) {
        this.fallbackPlay = new FallbackEngine();
        await this.fallbackPlay.init();
      }
      const depth = level.elo <= 800 ? 1 : level.elo <= 1400 ? 2 : 3;
      const res = await this.fallbackPlay.analyse({ fen, depth, movetime: 1200, multiPV: 3, onInfo });
      return { ...res, level, engine: 'fallback' };
    }

    const multiPV = Math.max(1, level.multiPV);
    this.playEngine.newGame();
    const res = await this.playEngine.analyse({
      fen,
      depth: level.depth,
      movetime: level.movetime,
      multiPV,
      skill: level.skill,
      limitStrength: level.limitStrength,
      elo: level.elo,
      onInfo
    });

    let chosen = res.lines[0];
    if (level.temp > 0 && res.lines.length > 1) {
      const bestScore = res.lines[0].scoreMove;
      const candidates = res.lines.filter((line) => bestScore - line.scoreMove <= level.window);
      const weights = candidates.map((line) => Math.exp(-Math.max(0, bestScore - line.scoreMove) / level.temp));
      const total = weights.reduce((a, b) => a + b, 0);
      let roll = Math.random() * total;
      for (let i = 0; i < candidates.length; i += 1) {
        roll -= weights[i];
        if (roll <= 0) { chosen = candidates[i]; break; }
      }
    }
    return { bestMove: chosen?.bestMove || res.bestMove, lines: res.lines, scoreWhite: res.scoreWhite, mateWhite: res.mateWhite, level, engine: 'stockfish' };
  }

  stopAnalysis() {
    this.analysisEngine.stop();
  }

  stopPlay() {
    this.playEngine.stop();
  }

  restart() {
    this.playEngine.dispose();
    this.analysisEngine.dispose();
    this.fallbackPlay?.dispose();
    this.fallbackAnalysis?.dispose();
    this.playEngine = new UciEngine();
    this.analysisEngine = new UciEngine();
    this.fallbackPlay = null;
    this.fallbackAnalysis = null;
    this.initPromise = null;
    this.analysisInitPromise = null;
    this.usingFallback = false;
    return this.init();
  }

  dispose() {
    this.playEngine.dispose();
    this.analysisEngine.dispose();
    this.fallbackPlay?.dispose();
    this.fallbackAnalysis?.dispose();
  }
}
