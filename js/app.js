// Application context shared by every view.
import { loadState, saveState, flush, exportState, importState, recordDailyActivity } from './storage.js';
import { EngineService } from './engine.js';
import { setSoundEnabled } from './sound.js';
import * as ui from './ui.js';
import { ensureCosmetics } from './cosmetics.js';
import { ensureProgression, recordActivity, syncLevel } from './progression.js';

export const events = {
  emit(name, detail = null) {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  },
  on(name, handler) {
    const wrapped = (event) => handler(event.detail);
    window.addEventListener(name, wrapped);
    return () => window.removeEventListener(name, wrapped);
  }
};

export const BOARD_THEMES = [
  { id: 'wood', name: 'Classic wood', light: '#f0d9b5', dark: '#b58863' },
  { id: 'green', name: 'Tournament green', light: '#eef1d5', dark: '#7d9b63' },
  { id: 'blue', name: 'Cool blue', light: '#e3e8ec', dark: '#8296a8' },
  { id: 'slate', name: 'Slate', light: '#c8d1da', dark: '#5b6d82' },
  { id: 'emerald', name: 'Emerald', light: '#e9ecdf', dark: '#5e7c6a' },
  { id: 'rose', name: 'Rosewood', light: '#f4e3e1', dark: '#b07a7f' }
];

export const PIECE_SETS = [
  { id: 'cburnett', name: 'Cburnett', credit: 'Wikimedia / Lichess · CC BY-SA 3.0' },
  { id: 'staunty', name: 'Staunty', credit: 'Lichess · CC BY-NC-SA 4.0' },
  { id: 'merida', name: 'Merida', credit: 'Lichess · CC BY-SA 3.0' },
  { id: 'alpha', name: 'Alpha', credit: 'Lichess · CC BY-SA 4.0' }
];

export function createApp() {
  const state = loadState();
  const app = {
    state,
    ui,
    events,
    boardThemes: BOARD_THEMES,
    pieceSets: PIECE_SETS,
    pendingAnalysisGameId: null,
    currentRoute: 'dashboard',
    engine: null,

    get settings() { return state.settings; },

    save(options) {
      saveState(state, options);
      events.emit('data:changed', { area: 'state' });
    },

    saveNow() {
      flush();
    },

    applySettings() {
      document.documentElement.dataset.boardTheme = state.settings.boardTheme;
      document.documentElement.dataset.pieceSet = state.settings.pieceSet;
      document.documentElement.dataset.quality = state.settings.visualQuality || 'medium';
      document.documentElement.dataset.board3d = state.settings.board3d ? 'on' : 'off';
      document.documentElement.dataset.reducedEffects = state.settings.reducedEffects ? 'on' : 'off';
      setSoundEnabled(state.settings.sound);
      this.save();
      events.emit('settings:changed', state.settings);
    },

    touchActivity(key) {
      recordDailyActivity(state, key);
      recordActivity(this, key);
      saveState(state);
      events.emit('data:changed', { area: 'activity' });
      syncLevel(this);
    },

    syncProgression() {
      return syncLevel(this);
    },

    exportBackup() {
      return exportState(state);
    },

    importBackup(text) {
      const next = importState(text);
      Object.keys(state).forEach((key) => { delete state[key]; });
      Object.assign(state, next);
      saveState(state, { immediate: true });
      this.applySettings();
      events.emit('data:changed', { area: 'all' });
      return next;
    },

    async ensureEngine() {
      if (!this.engine) {
        this.engine = new EngineService({
          onStatus: (status) => events.emit('engine:status', status)
        });
      }
      return this.engine.init();
    },

    async ensureAnalysisEngine() {
      const engine = this.engine || new EngineService({ onStatus: (status) => events.emit('engine:status', status) });
      this.engine = engine;
      await engine.initAnalysis();
      return engine;
    },

    navigate(route) {
      if (location.hash === `#/${route}`) return;
      location.hash = `#/${route}`;
    },

    setSound(on) {
      state.settings.sound = Boolean(on);
      setSoundEnabled(state.settings.sound);
      this.save();
    }
  };

  ensureProgression(app);
  ensureCosmetics(app);
  setSoundEnabled(state.settings.sound);
  app.applySettings();
  return app;
}

export function levelLabel(level) {
  if (!level) return '';
  return `${level.name} · ≈${level.elo}`;
}
