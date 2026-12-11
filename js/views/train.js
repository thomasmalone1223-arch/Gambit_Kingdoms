// Training hub: four separate environments with honest progress tracking.
import { icon } from '../icons.js';
import { escapeHtml, fmtPercent } from '../utils.js';
import { createTacticsTrainer } from '../training/tactics.js';
import { createEndgameTrainer } from '../training/endgames.js';
import { createCalculationTrainer } from '../training/calculation.js';
import { createBlunderTrainer } from '../training/blunder.js';

const MODES = [
  {
    id: 'tactics',
    name: 'Tactics',
    icon: 'target',
    blurb: 'Real positions from the Lichess puzzle database. Find the forcing move.',
    detail: '50 puzzles · 10 motifs · 5 levels',
    bucket: 'tactics'
  },
  {
    id: 'endgames',
    name: 'Endgames',
    icon: 'shield',
    blurb: 'Play the technique against the engine: basic mates, king and pawn, Lucena and Philidor.',
    detail: '10 theoretical drills',
    bucket: 'endgames'
  },
  {
    id: 'calculation',
    name: 'Calculation',
    icon: 'brain',
    blurb: 'Commit to a line before you see the answer, then compare with Stockfish.',
    detail: '8 positions · engine check',
    bucket: 'calculation'
  },
  {
    id: 'blunders',
    name: 'Blunder prevention',
    icon: 'alert-triangle',
    blurb: 'Spot hanging pieces, threats, unsafe kings and mate threats before they hurt you.',
    detail: '8 defensive exercises',
    bucket: 'blunders'
  }
];

const TRAINERS = {
  tactics: createTacticsTrainer,
  endgames: createEndgameTrainer,
  calculation: createCalculationTrainer,
  blunders: createBlunderTrainer
};

let mountedTrainer = null;

export default {
  render(root, app) {
    let active = 'tactics';
    let trainer = null;
    let panel = null;

    root.innerHTML = `
      <section class="training-hero">
        <div>
          <p class="eyebrow">${icon('graduation-cap', { size: 13 })} Training hall</p>
          <h2 class="display">Practise the parts that decide games.</h2>
          <p class="lead">Four focused environments. Every answer is checked, every score is real, and your progress stays in this browser.</p>
        </div>
        <div class="training-hero-stats" id="train-hero-stats"></div>
      </section>
      <div class="training-mode-grid" id="train-mode-grid"></div>
      <div class="training-tabs-row">
        <div class="tabs" role="tablist" aria-label="Training modes">
          ${MODES.map((mode) => `<button class="tab" role="tab" data-mode="${mode.id}" aria-selected="${mode.id === active}" type="button">${icon(mode.icon, { size: 14 })}<span>${mode.name}</span></button>`).join('')}
        </div>
        <span class="training-tabs-note">${icon('info', { size: 12 })} Progress is saved locally.</span>
      </div>
      <section class="training-panel" id="train-panel" role="tabpanel"></section>
    `;

    const heroStats = root.querySelector('#train-hero-stats');
    const modeGrid = root.querySelector('#train-mode-grid');
    panel = root.querySelector('#train-panel');

    function bucketFor(mode) {
      return app.state.training[mode.bucket] || { attempts: 0, solved: 0, byId: {} };
    }

    function totals() {
      const buckets = MODES.map(bucketFor);
      const attempts = buckets.reduce((sum, b) => sum + Number(b.attempts || 0), 0);
      const solved = buckets.reduce((sum, b) => sum + Number(b.solved || 0), 0);
      return { attempts, solved, accuracy: attempts ? (solved / attempts) * 100 : null };
    }

    function recommended() {
      const scored = MODES.map((mode) => {
        const b = bucketFor(mode);
        const attempts = Number(b.attempts || 0);
        const solved = Number(b.solved || 0);
        const rate = attempts ? solved / attempts : 0;
        return { mode, attempts, rate };
      });
      scored.sort((a, b) => (a.attempts === 0 ? -1 : a.rate) - (b.attempts === 0 ? -1 : b.rate));
      return scored[0];
    }

    function renderHero() {
      const { attempts, solved, accuracy } = totals();
      const streak = app.state.stats?.streak?.current || 0;
      heroStats.innerHTML = `
        <div class="training-hero-stat"><strong>${solved}</strong><span>problems solved</span></div>
        <div class="training-hero-stat"><strong>${attempts}</strong><span>attempts</span></div>
        <div class="training-hero-stat"><strong>${accuracy === null ? '—' : fmtPercent(accuracy)}</strong><span>accuracy</span></div>
        <div class="training-hero-stat"><strong>${streak}</strong><span>day streak</span></div>
      `;
    }

    function renderModes() {
      const rec = recommended();
      modeGrid.innerHTML = MODES.map((mode) => {
        const b = bucketFor(mode);
        const attempts = Number(b.attempts || 0);
        const solved = Number(b.solved || 0);
        const pct = attempts ? Math.min(100, Math.round((solved / attempts) * 100)) : 0;
        const isRecommended = rec.mode.id === mode.id;
        return `<article class="training-mode-card ${active === mode.id ? 'is-active' : ''}" data-mode="${mode.id}">
          <div class="training-mode-top">
            <span class="training-mode-icon">${icon(mode.icon, { size: 20 })}</span>
            ${isRecommended ? `<span class="badge badge-gold">Recommended</span>` : ''}
          </div>
          <h3>${mode.name}</h3>
          <p>${mode.blurb}</p>
          <div class="training-mode-meta"><span>${mode.detail}</span><span>${solved}/${attempts}</span></div>
          <div class="progress thin"><span style="width:${pct}%"></span></div>
          <button class="btn btn-sm ${active === mode.id ? 'btn-primary' : 'btn-outline'}" type="button" data-start="${mode.id}">${active === mode.id ? 'Training now' : 'Open'} ${icon('arrow-right', { size: 13 })}</button>
        </article>`;
      }).join('');
    }

    function refreshHub() {
      renderHero();
      renderModes();
    }

    function setActive(modeId) {
      if (!TRAINERS[modeId]) return;
      active = modeId;
      trainer?.destroy?.();
      trainer = null;
      panel.innerHTML = '';
      root.querySelectorAll('.tab[data-mode]').forEach((tab) => {
        const selected = tab.dataset.mode === modeId;
        tab.classList.toggle('active', selected);
        tab.setAttribute('aria-selected', String(selected));
      });
      renderModes();
      trainer = TRAINERS[modeId](panel, app, { onProgress: refreshHub });
      mountedTrainer = trainer;
      refreshHub();
    }

    modeGrid.addEventListener('click', (event) => {
      const start = event.target.closest('[data-start]');
      const card = event.target.closest('[data-mode]');
      const mode = start?.dataset.start || card?.dataset.mode;
      if (mode) setActive(mode);
    });
    root.querySelector('.tabs').addEventListener('click', (event) => {
      const tab = event.target.closest('.tab[data-mode]');
      if (tab) setActive(tab.dataset.mode);
    });

    refreshHub();
    setActive(active);

    return {
      destroy() {
        trainer?.destroy?.();
        trainer = null;
        mountedTrainer = null;
      }
    };
  },
  destroy() {
    mountedTrainer?.destroy?.();
    mountedTrainer = null;
  }
};
