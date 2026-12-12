// Settings: appearance, coach, engine and local data.
import { ChessBoard } from '../board.js';
import { icon } from '../icons.js';
import { toast, confirmDialog } from '../ui.js';
import { downloadFile, pickTextFile, escapeHtml, fmtNumber } from '../utils.js';
import { STORAGE_KEY } from '../storage.js';
import { playSound } from '../sound.js';

let rootEl = null;
let previewBoard = null;
let destroyed = false;

const COACH_MODES = [
  { id: 'beginner', name: 'Beginner', blurb: 'Plain language, one idea at a time. Piece safety, development, centre control and basic mates.' },
  { id: 'intermediate', name: 'Intermediate', blurb: 'Tactical combinations, pawn structures, plans and the reason behind each good move.' },
  { id: 'advanced', name: 'Advanced', blurb: 'Candidate moves, calculation, exchanges, long-term evaluation and engine lines.' }
];

export default {
  render(root, app) {
    rootEl = root;
    destroyed = false;
    const s = app.settings;
    const status = app.engine?.status || { state: 'loading', detail: 'Not started' };
    const used = storageSize();

    root.innerHTML = `
      <div class="settings-grid">
        <div class="stack">
          <section class="card">
            <div class="card-head"><h3>${icon('layers', { size: 15 })} Appearance</h3><span class="tiny faint">Saved in this browser</span></div>
            <div class="card-body">
              <div class="setting-row" style="align-items:flex-start">
                <div class="setting-copy"><strong>Board theme</strong><small>Choose the square colours that are easiest on your eyes.</small></div>
                <div class="theme-grid" id="theme-grid">
                  ${app.boardThemes.map((theme) => `<button type="button" class="theme-swatch ${s.boardTheme === theme.id ? 'selected' : ''}" data-theme="${theme.id}" title="${theme.name}" aria-label="${theme.name}" aria-pressed="${s.boardTheme === theme.id}"><span><i style="background:${theme.light}"></i><i style="background:${theme.dark}"></i><i style="background:${theme.dark}"></i><i style="background:${theme.light}"></i></span></button>`).join('')}
                </div>
              </div>
              <div class="setting-row" style="align-items:flex-start">
                <div class="setting-copy"><strong>Piece set</strong><small>Four genuine Lichess piece sets. Credits are listed below.</small></div>
                <div class="piece-grid" id="piece-grid">
                  ${app.pieceSets.map((set) => `<button type="button" class="piece-swatch ${s.pieceSet === set.id ? 'selected' : ''}" data-set="${set.id}" title="${set.name}" aria-label="${set.name}" aria-pressed="${s.pieceSet === set.id}"><img src="assets/pieces/${set.id}/wN.svg" alt=""></button>`).join('')}
                </div>
              </div>
              <div class="setting-row">
                <div class="setting-copy"><strong>Board coordinates</strong><small>Show file letters and rank numbers on the board.</small></div>
                <label class="switch"><input type="checkbox" id="toggle-coords" ${s.showCoords ? 'checked' : ''}><span class="switch-track"></span><span>Show</span></label>
              </div>
              <div class="setting-row">
                <div class="setting-copy"><strong>Piece movement</strong><small>Animate pieces when they move.</small></div>
                <label class="switch"><input type="checkbox" id="toggle-animation" ${s.animation ? 'checked' : ''}><span class="switch-track"></span><span>Animate</span></label>
              </div>
              <div class="setting-row">
                <div class="setting-copy"><strong>Sound</strong><small>Short sounds for moves, captures, checks and the end of a game.</small></div>
                <label class="switch"><input type="checkbox" id="toggle-sound" ${s.sound ? 'checked' : ''}><span class="switch-track"></span><span>Sound on</span></label>
              </div>
              <div class="setting-row">
                <div class="setting-copy"><strong>3D board</strong><small>Obsidian pieces, raised tiles and real shadows. The 2D board stays available if your device is slow or WebGL is missing.</small></div>
                <label class="switch"><input type="checkbox" id="toggle-3d" ${s.board3d ? 'checked' : ''}><span class="switch-track"></span><span>3D</span></label>
              </div>
              <div class="setting-row">
                <div class="setting-copy"><strong>Visual quality</strong><small>Low turns off shadows and reflections. High adds softer shadows and richer metal. Medium suits most devices.</small></div>
                <select class="select" id="quality-select" aria-label="3D visual quality" style="max-width:150px">
                  <option value="low" ${s.visualQuality === 'low' ? 'selected' : ''}>Low</option>
                  <option value="medium" ${s.visualQuality === 'medium' || !s.visualQuality ? 'selected' : ''}>Medium</option>
                  <option value="high" ${s.visualQuality === 'high' ? 'selected' : ''}>High</option>
                </select>
              </div>
              <div class="setting-row">
                <div class="setting-copy"><strong>Checkmate cinematic</strong><small>A short, skippable finish after a checkmate. It never changes the result or the saved game.</small></div>
                <label class="switch"><input type="checkbox" id="toggle-cinematics" ${s.cinematics ? 'checked' : ''}><span class="switch-track"></span><span>Play</span></label>
              </div>
              <div class="setting-row">
                <div class="setting-copy"><strong>Reduce visual effects</strong><small>Fewer particles, no camera drift and no cinematic. Recommended on older laptops and phones.</small></div>
                <label class="switch"><input type="checkbox" id="toggle-effects" ${s.reducedEffects ? 'checked' : ''}><span class="switch-track"></span><span>Reduce</span></label>
              </div>
              <div class="mt-2">
                <p class="label mb-1">Preview</p>
                <div style="max-width:330px;margin:0 auto" id="settings-preview"></div>
                <p class="tiny faint text-center" style="margin-top:6px">This is the 2D preview. The 3D set is on the board in Play and in the <a class="link" href="#/armory">Armoury</a>.</p>
              </div>
            </div>
          </section>

          <section class="card">
            <div class="card-head"><h3>${icon('graduation-cap', { size: 15 })} Your coach</h3><span class="tiny faint">Default teaching mode</span></div>
            <div class="card-body">
              <div class="setting-row" style="align-items:flex-start;border-bottom:0;padding-top:0">
                <div class="setting-copy"><strong>Explanation depth</strong><small>You can switch mode at any time inside the Coach panel during a game.</small></div>
              </div>
              <div class="stack" style="gap:8px" id="coach-modes">
                ${COACH_MODES.map((mode) => `<label class="level-option" style="display:block;cursor:pointer">
                  <input type="radio" name="coach-mode" value="${mode.id}" ${s.teacherMode === mode.id ? 'checked' : ''}>
                  <span class="lv" style="padding:13px 14px">
                    <strong style="font-size:13px">${mode.name}</strong>
                    <small style="font-size:11.5px;line-height:1.55;color:var(--text-faint);margin-top:3px">${mode.blurb}</small>
                  </span>
                </label>`).join('')}
              </div>
              <p class="tiny faint mt-2" style="line-height:1.6">The coach uses Stockfish evaluations plus board-rule checks for hanging pieces, pins, forks, threats and structure. It never claims that an engine score is a human rating.</p>
            </div>
          </section>

          <section class="card">
            <div class="card-head"><h3>${icon('cpu', { size: 15 })} Engine</h3><span class="badge ${status.state === 'ready' ? 'badge-accent' : status.state === 'fallback' ? 'badge-info' : status.state === 'error' ? 'badge-danger' : 'badge-warn'}">${escapeHtml(statusLabel(status))}</span></div>
            <div class="card-body">
              <div class="status-list">
                <div><span>Engine</span><strong>Stockfish 19 · lite single-threaded (WASM)</strong></div>
                <div><span>Status</span><strong>${escapeHtml(status.detail || 'Not started')}</strong></div>
                <div><span>Runs in</span><strong>Web Worker · no page freezing</strong></div>
                <div><span>Fallback</span><strong>Built-in search engine if Stockfish cannot load</strong></div>
              </div>
              <p class="tiny faint mt-2" style="line-height:1.6">The engine files are stored in this project, so Stockfish works offline after the page is cached. The fallback engine is much weaker and is labelled as such wherever it appears.</p>
              <div class="row mt-2">
                <button class="btn btn-sm btn-outline" id="test-engine">${icon('play-circle', { size: 14 })} Test engine</button>
                <button class="btn btn-sm btn-ghost" id="restart-engine">${icon('refresh', { size: 14 })} Restart engine</button>
              </div>
              <p class="tiny faint mt-1" id="engine-test-result"></p>
            </div>
          </section>
        </div>

        <div class="stack">
          <section class="card pad">
            <h3 style="font-size:14px">${icon('lock', { size: 15 })} Your data</h3>
            <p class="small muted" style="margin-top:6px;line-height:1.6">Games, training results and settings live in this browser's local storage. No account is required. There is no cloud sync.</p>
            <div class="status-list mt-2">
              <div><span>Local data</span><strong>${used === null ? 'Unavailable' : fmtNumber(used / 1024, 1) + ' KB'}</strong></div>
              <div><span>Games saved</span><strong>${fmtNumber(app.state.games?.length || 0)}</strong></div>
              <div><span>Storage key</span><strong class="mono tiny">${escapeHtml(STORAGE_KEY)}</strong></div>
            </div>
            <div class="two-col mt-2">
              <button class="btn btn-sm btn-outline" id="export-data">${icon('download', { size: 14 })} Export backup</button>
              <button class="btn btn-sm btn-outline" id="import-data">${icon('upload', { size: 14 })} Import backup</button>
            </div>
            <hr class="divider">
            <button class="btn btn-sm btn-danger btn-block" id="reset-data">${icon('trash', { size: 14 })} Reset all progress</button>
            <p class="tiny faint" style="margin-top:7px;line-height:1.55">Export a backup before resetting. This cannot be undone.</p>
          </section>

          <section class="card pad">
            <h3 style="font-size:14px">${icon('info', { size: 15 })} About</h3>
            <p class="small muted" style="margin-top:6px">GAMBIT Chess Academy is a local-first study tool built with HTML, CSS and JavaScript. It is not affiliated with Chess.com or Lichess.</p>
            <p class="tiny faint" style="margin-top:6px;line-height:1.6"><b class="gold">Version 1.00.</b> The original GAMBIT work is free to use and share in public with clear credit; do not copy or spread it without credit. Third-party components keep their own licences.</p>
            <dl class="about-list mt-2">
              <dt>Rules</dt><dd>chess.js 1.4.0 (BSD-2-Clause)</dd>
              <dt>Engine</dt><dd>Stockfish.js 19 lite single-threaded (GPL-3.0)</dd>
              <dt>Opening data</dt><dd>lichess-org/chess-openings (CC0 1.0)</dd>
              <dt>Tactics</dt><dd>Lichess puzzle database, CC0. Puzzle ratings are Lichess ratings.</dd>
              <dt>Pieces</dt><dd>Cburnett (CC BY-SA 3.0), Staunty (CC BY-NC-SA 4.0), Merida and Alpha (see Lichess credits)</dd>
              <dt>3D</dt><dd>Three.js r170 (MIT). Royal Obsidian pieces are generated from geometry in the browser.</dd>
            </dl>
            <p class="tiny faint mt-2" style="line-height:1.6">Chess.js and the Stockfish licence texts are included in the <span class="mono">vendor</span> and <span class="mono">engine</span> folders. Offline caching depends on the browser's service-worker support.</p>
            <a class="btn btn-sm btn-ghost mt-2" href="#/library">${icon('book-open', { size: 14 })} Open the library</a>
          </section>
        </div>
      </div>`;

    buildPreview(app);
    bind(root, app);
  },
  destroy() {
    destroyed = true;
    previewBoard?.destroy();
    previewBoard = null;
    rootEl = null;
  }
};

function statusLabel(status) {
  if (status.state === 'ready') return 'Ready';
  if (status.state === 'fallback') return 'Fallback active';
  if (status.state === 'error') return 'Unavailable';
  if (status.state === 'loading') return 'Loading';
  return 'Idle';
}

function buildPreview(app) {
  const host = rootEl?.querySelector('#settings-preview');
  if (!host) return;
  previewBoard?.destroy();
  previewBoard = new ChessBoard(host, {
    fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 9',
    theme: app.settings.boardTheme,
    pieceSet: app.settings.pieceSet,
    showCoords: app.settings.showCoords,
    animation: app.settings.animation,
    interactive: false,
    orientation: 'white'
  });
}

function storageSize() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? new Blob([raw]).size : 0;
  } catch { return null; }
}

function bind(root, app) {
  root.querySelector('#theme-grid').addEventListener('click', (event) => {
    const button = event.target.closest('[data-theme]');
    if (!button) return;
    app.settings.boardTheme = button.dataset.theme;
    root.querySelectorAll('.theme-swatch').forEach((swatch) => {
      const selected = swatch === button;
      swatch.classList.toggle('selected', selected);
      swatch.setAttribute('aria-pressed', String(selected));
    });
    applyPreview(app);
    app.applySettings();
    playSound('click');
  });

  root.querySelector('#piece-grid').addEventListener('click', (event) => {
    const button = event.target.closest('[data-set]');
    if (!button) return;
    app.settings.pieceSet = button.dataset.set;
    root.querySelectorAll('.piece-swatch').forEach((swatch) => {
      const selected = swatch === button;
      swatch.classList.toggle('selected', selected);
      swatch.setAttribute('aria-pressed', String(selected));
    });
    applyPreview(app);
    app.applySettings();
    playSound('click');
  });

  root.querySelector('#toggle-coords').addEventListener('change', (event) => {
    app.settings.showCoords = event.target.checked;
    applyPreview(app);
    app.applySettings();
  });
  root.querySelector('#toggle-animation').addEventListener('change', (event) => {
    app.settings.animation = event.target.checked;
    applyPreview(app);
    app.applySettings();
  });
  root.querySelector('#toggle-sound').addEventListener('change', (event) => {
    app.setSound(event.target.checked);
    if (event.target.checked) playSound('move');
    toast(event.target.checked ? 'Sound is on.' : 'Sound is off.', 'info', { timeout: 1600 });
  });
  root.querySelector('#toggle-3d').addEventListener('change', (event) => {
    app.settings.board3d = event.target.checked;
    app.applySettings();
    toast(event.target.checked ? '3D board on. Open Play or press 3D on the board.' : '3D board off. The 2D board is active.', 'info', { timeout: 2600 });
  });
  root.querySelector('#quality-select').addEventListener('change', (event) => {
    app.settings.visualQuality = event.target.value;
    app.applySettings();
    toast(`3D quality: ${event.target.value}. New boards use it.`, 'info', { timeout: 2200 });
  });
  root.querySelector('#toggle-cinematics').addEventListener('change', (event) => {
    app.settings.cinematics = event.target.checked;
    app.applySettings();
    toast(event.target.checked ? 'Checkmate cinematics are on.' : 'Checkmate cinematics are off.', 'info', { timeout: 1800 });
  });
  root.querySelector('#toggle-effects').addEventListener('change', (event) => {
    app.settings.reducedEffects = event.target.checked;
    app.applySettings();
    toast(event.target.checked ? 'Visual effects reduced.' : 'Visual effects restored.', 'info', { timeout: 1800 });
  });
  root.querySelector('#coach-modes').addEventListener('change', (event) => {
    const value = event.target.value;
    if (!value) return;
    app.settings.teacherMode = value;
    app.save();
    toast(`Default teaching mode: ${value}. The Coach panel will use it in your next game.`, 'success', { timeout: 3000 });
  });

  root.querySelector('#test-engine').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const output = root.querySelector('#engine-test-result');
    button.disabled = true;
    output.textContent = 'Testing Stockfish…';
    try {
      await app.ensureAnalysisEngine();
      const result = await app.engine.analyse('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { depth: 10, movetime: 900, multiPV: 1 });
      const best = result?.bestMove;
      if (!best) throw new Error('No best move returned');
      output.textContent = `Engine working: best move ${best}, depth ${result.depth || '—'}. ${app.engine.status.state === 'fallback' ? 'Fallback engine active.' : 'Stockfish active.'}`;
      toast('Engine test passed.', 'success');
    } catch (error) {
      output.textContent = `Engine test failed: ${error.message || 'unknown error'}`;
      toast('Engine test failed.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  root.querySelector('#restart-engine').addEventListener('click', async (event) => {
    event.currentTarget.disabled = true;
    toast('Restarting the engine…', 'info', { timeout: 1800 });
    try {
      await app.engine.restart();
      toast(`Engine restarted: ${app.engine.status.detail}.`, 'success');
      if (!destroyed) render(root, app);
    } catch {
      toast('The engine could not restart.', 'error');
    }
  });

  root.querySelector('#export-data').addEventListener('click', () => {
    downloadFile(`chess-academy-backup-${new Date().toISOString().slice(0, 10)}.json`, app.exportBackup(), 'application/json');
    toast('Backup exported.');
  });

  root.querySelector('#import-data').addEventListener('click', async () => {
    try {
      const file = await pickTextFile('.json,application/json');
      const ok = await confirmDialog({
        title: 'Replace local data?',
        message: 'Importing a backup replaces your current games, training results and settings. Export the current data first if you are unsure.',
        confirmText: 'Import backup',
        danger: true
      });
      if (!ok) return;
      app.importBackup(file.text);
      toast('Backup imported. Reloading…', 'success');
      setTimeout(() => location.reload(), 700);
    } catch (error) {
      if (error?.message !== 'No file chosen') toast('That backup could not be imported: ' + (error.message || 'invalid file'), 'error');
    }
  });

  root.querySelector('#reset-data').addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Reset all progress?',
      message: 'This removes every saved game, training result, achievement and setting from this browser. Export a backup first. This cannot be undone.',
      confirmText: 'Delete everything',
      danger: true
    });
    if (!ok) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    } catch {
      toast('Could not clear storage.', 'error');
    }
  });
}

function applyPreview(app) {
  if (!previewBoard) return;
  previewBoard.setTheme(app.settings.boardTheme);
  previewBoard.setPieceSet(app.settings.pieceSet);
  previewBoard.setShowCoords(app.settings.showCoords);
  previewBoard.setAnimation(app.settings.animation);
}
