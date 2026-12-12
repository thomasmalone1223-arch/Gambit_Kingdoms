// App bootstrap: shell chrome, hash router and engine status.
import { createApp } from './app.js';
import { initIcons } from './icons.js';
import { flush } from './storage.js';
import { initShell, setPage, toast } from './ui.js';
import { $, $$ } from './utils.js';
import { getProgression, syncLevel } from './progression.js';

const ROUTES = {
  dashboard: { title: 'Dashboard', subtitle: 'Your training overview', load: () => import('./views/dashboard.js') },
  journey: { title: 'Journey', subtitle: 'Five chapters, the lost vault and seven boss oaths', load: () => import('./views/journey.js') },
  play: { title: 'Play', subtitle: 'Play chess against Stockfish or a friend', load: () => import('./views/play.js') },
  armory: { title: "King's Armoury", subtitle: 'Turn, dress and equip your king', load: () => import('./views/armory.js') },
  openings: { title: 'Opening explorer', subtitle: 'Study, explore and practise your repertoire', load: () => import('./views/openings.js') },
  train: { title: 'Training', subtitle: 'Tactics, endgames, calculation and blunder drills', load: () => import('./views/train.js') },
  analysis: { title: 'Game analysis', subtitle: 'Review your games move by move', load: () => import('./views/analysis.js') },
  library: { title: 'Chess library', subtitle: 'Lessons, patterns, players and famous games', load: () => import('./views/library.js') },
  progress: { title: 'Progress', subtitle: 'Levels, quests, achievements and the season', load: () => import('./views/progress.js') },
  stats: { title: 'Statistics', subtitle: 'Your progress and playing strength', load: () => import('./views/stats.js') },
  settings: { title: 'Settings', subtitle: 'Board, pieces, coach and your data', load: () => import('./views/settings.js') }
};

const app = createApp();
let current = null;
let renderToken = 0;
const main = $('#main');

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, '').split('?')[0];
  const name = hash.split('/')[0] || 'dashboard';
  return ROUTES[name] ? name : 'dashboard';
}

function setActiveNav(route) {
  $$('.nav-link, .mobile-nav a').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === route);
  });
}

function renderError(route, error) {
  console.error(`Could not open ${route}:`, error);
  main.innerHTML = `<div class="card pad" style="max-width:620px;margin:60px auto">
    <p class="eyebrow">Something went wrong</p>
    <h2 style="margin:8px 0 6px;font-size:22px">This section could not load</h2>
    <p class="muted small">The page file may be missing or broken. Your saved progress is safe.</p>
    <p class="mono tiny" style="margin-top:12px;color:var(--danger)">${String(error?.message || error)}</p>
    <a class="btn btn-primary" href="#/dashboard" style="margin-top:16px">Back to dashboard</a>
  </div>`;
}

async function renderRoute(name) {
  const route = ROUTES[name] || ROUTES.dashboard;
  const token = ++renderToken;
  if (current?.destroy) {
    try { current.destroy(); } catch (error) { console.warn('View cleanup failed', error); }
  }
  current = null;
  app.currentRoute = name;
  setActiveNav(name);
  setPage(route.title, route.subtitle);
  main.innerHTML = '';
  main.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'instant' });
  try {
    const module = await route.load();
    if (token !== renderToken) return;
    const view = module.default || module;
    current = view;
    if (typeof view.render === 'function') {
      await view.render(main, app);
    } else {
      throw new Error('View has no render function');
    }
    main.firstElementChild?.classList.add('view-enter');
  } catch (error) {
    if (token !== renderToken) return;
    renderError(name, error);
  }
}

function handleRoute() {
  const route = currentRoute();
  if (!location.hash) {
    history.replaceState(null, '', '#/dashboard');
  }
  renderRoute(route);
}

function refreshPlayerChip() {
  const button = $('#player-chip');
  if (!button) return;
  try {
    const progress = getProgression(app);
    const name = app.state.profile?.name || 'Guest';
    const crest = app.state.profile?.crest || 'wK';
    const set = app.settings?.pieceSet || 'cburnett';
    const level = progress.level;
    const title = progress.title?.name || 'Student of the game';
    $('#player-chip-name').textContent = name;
    $('#player-chip-level').textContent = `Level ${level}`;
    $('#player-chip-title').textContent = title;
    const image = $('#player-chip-crest');
    if (image) image.src = `assets/pieces/${set}/${crest}.svg`;
    button.dataset.level = String(level);
    button.setAttribute('aria-label', `${name}, level ${level}, ${title}. Open progress`);
  } catch (error) {
    console.warn('Could not refresh the player chip:', error);
  }
}

function celebrateLevel(detail) {
  if (!detail?.level) return;
  const title = detail.title?.name || 'New rank';
  const next = detail.nextTitle?.level ? `Your next title is ${detail.nextTitle.name} at level ${detail.nextTitle.level}.` : 'You have reached the highest title.';
  app.ui.openModal({
    title: `Level ${detail.level}`,
    subtitle: 'A new rank in the academy',
    body: `<div class="levelup-card">
      <div class="levelup-ring"><span class="levelup-crown">${icon('crown', { size: 30 })}</span><strong>${detail.level}</strong><small>level</small></div>
      <p class="eyebrow">New title unlocked</p>
      <h3>${title}</h3>
      <p class="small muted" style="max-width:330px;margin:8px auto 0">${next}</p>
      <a class="btn btn-sm btn-gold" href="#/progress" style="margin-top:16px">See your progress ${icon('arrow-right', { size: 13 })}</a>
    </div>`,
    wide: false,
    actions: [{ label: 'Continue', variant: 'btn-outline' }]
  });
}

function updateEngineStatus(status) {
  const pill = $('#engine-status');
  const text = $('#engine-status-text');
  const sidebar = $('#sidebar-engine');
  const sidebarName = $('#sidebar-engine-name');
  const sidebarDetail = $('#sidebar-engine-detail');
  if (!pill) return;
  pill.dataset.state = status.state;
  if (text) {
    text.textContent = status.state === 'ready' ? 'Stockfish ready'
      : status.state === 'fallback' ? 'Fallback engine'
        : status.state === 'error' ? 'Engine offline' : 'Engine starting…';
  }
  if (sidebar) sidebar.dataset.state = status.state;
  if (sidebarName) sidebarName.textContent = status.state === 'fallback' ? 'Built-in engine' : 'Stockfish 19';
  if (sidebarDetail) sidebarDetail.textContent = status.detail;
}

function boot() {
  initIcons();
  initShell();
  updateEngineStatus({ state: 'loading', detail: 'Starting Stockfish…' });
  window.addEventListener('engine:status', (event) => updateEngineStatus(event.detail));
  window.addEventListener('hashchange', handleRoute);
  window.addEventListener('data:changed', refreshPlayerChip);
  window.addEventListener('progress:levelup', (event) => { refreshPlayerChip(); celebrateLevel(event.detail); });
  window.addEventListener('profile:changed', refreshPlayerChip);
  $('#player-chip')?.addEventListener('click', () => { location.hash = '#/progress'; });
  window.addEventListener('beforeunload', () => flush());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

  app.ensureEngine().then((status) => {
    if (status.state === 'fallback') {
      toast('Stockfish could not start. The built-in fallback engine is active and much weaker.', 'warn', { timeout: 7000 });
    } else if (status.state === 'error') {
      toast('The chess engine could not start. Training features still work; AI play is unavailable.', 'error', { timeout: 8000 });
    }
  });

  refreshPlayerChip();
  syncLevel(app);
  handleRoute();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch((error) => console.warn('Offline cache unavailable:', error));
  }
}

window.app = app;
boot();
