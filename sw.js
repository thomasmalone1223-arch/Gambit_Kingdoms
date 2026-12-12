// Offline cache for GAMBIT Chess Academy.
// The app shell, chess library, engine, pieces and opening data are cached after first load.
const VERSION = 'cta-v1.5.0';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './css/board.css',
  './css/openings.css',
  './css/analysis.css',
  './css/training.css',
  './css/library.css',
  './css/stats.css',
  './css/teacher.css',
  './css/obsidian.css',
  './css/progress.css',
  './vendor/chess.js',
  './vendor/three.module.min.js',
  './js/main.js',
  './js/app.js',
  './js/icons.js',
  './js/ui.js',
  './js/utils.js',
  './js/storage.js',
  './js/sound.js',
  './js/board.js',
  './js/engine.js',
  './js/simple-engine.js',
  './js/fallback-worker.js',
  './js/teacher.js',
  './js/stats.js',
  './js/achievements.js',
  './js/game-analysis.js',
  './js/progression.js',
  './js/quests.js',
  './js/recommendations.js',
  './js/guided-lessons.js',
  './js/openings.js',
  './js/training/tactics.js',
  './js/training/endgames.js',
  './js/training/calculation.js',
  './js/training/blunder.js',
  './js/views/dashboard.js',
  './js/views/play.js',
  './js/views/openings.js',
  './js/views/train.js',
  './js/views/analysis.js',
  './js/views/library.js',
  './js/views/stats.js',
  './js/views/settings.js',
  './js/views/journey.js',
  './js/views/progress.js',
  './js/views/armory.js',
  './js/cinematic.js',
  './js/cosmetics.js',
  './js/journey.js',
  './js/three/pieces.js',
  './js/three/board3d.js',
  './js/three/king-studio.js',
  './data/openings.json',
  './data/openings-guides.js',
  './data/puzzles.js',
  './data/endgames.js',
  './data/calculation.js',
  './data/blunders.js',
  './data/library.js',
  './engine/stockfish-19-lite-single.js',
  './engine/stockfish-19-lite-single.wasm'
];

// Every piece set must be available offline, not only the default set that the shell loads.
for (const set of ['cburnett', 'staunty', 'merida', 'alpha']) {
  for (const piece of ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP']) {
    SHELL.push(`./assets/pieces/${set}/${piece}.svg`);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.allSettled(SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' }))));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('cta-') && key !== VERSION).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        const cache = await caches.open(VERSION);
        cache.put(request, fresh.clone());
        return fresh;
      } catch {
        return (await caches.match(request)) || (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  // Code and styles stay fresh while online; media, engine and data load from cache first.
  const freshFirst = ['document', 'script', 'style', 'worker'].includes(request.destination);
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached && !freshFirst) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(VERSION);
        cache.put(request, response.clone());
      }
      return response;
    } catch {
      return cached || Response.error();
    }
  })());
});
