// Journey: a campaign map of six regions with sequential encounters and boss oaths.
import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';
import { openModal } from '../ui.js';
import { playSound } from '../sound.js';
import { LEVELS } from '../engine.js';
import {
  REGIONS, OATHS, entryFor, isRegionUnlocked, isMissionUnlocked,
  regionCleared, journeySummary, levelNameFor
} from '../journey.js';

let rootEl = null;
let appRef = null;
let destroyed = false;

export default {
  render(root, app) {
    rootEl = root;
    appRef = app;
    destroyed = false;
    const summary = journeySummary(app);

    root.innerHTML = `
      <section class="journey-hero">
        <div class="journey-hero-copy">
          <span class="eyebrow">${icon('compass', { size: 13 })} The long campaign</span>
          <h2 class="display">Six regions.<br><em>One crown.</em></h2>
          <p>Travel from a forgotten kingdom to the celestial hall, then descend into the sealed Vault. Most chapters hold three encounters and a boss with its own oath. The Vault holds two bosses behind two trials. Every condition is checked against your real moves.</p>
          <div class="row">
            <span class="badge badge-gold">${summary.cleared} / ${summary.total} encounters</span>
            <span class="badge badge-outline">${summary.stars} / ${summary.maxStars} stars</span>
            <span class="badge badge-outline">${summary.bosses} / ${summary.bossesTotal} bosses</span>
          </div>
          <div class="journey-progress"><span style="width:${summary.percent}%"></span></div>
        </div>
        <div class="journey-crest" aria-hidden="true">
          <div class="crest-ring"><img src="assets/pieces/cburnett/wK.svg" alt=""></div>
          <span class="crest-spark s1"></span><span class="crest-spark s2"></span><span class="crest-spark s3"></span>
        </div>
      </section>

      ${summary.campaignComplete ? `<div class="journey-campaign-banner complete">
        ${icon('crown', { size: 19 })}<div><strong>The Crownless King has fallen.</strong><span>All ${summary.bossesTotal} bosses are cleared. The Vault Crown is yours.</span></div>
        <a class="btn btn-sm btn-gold" href="#/armory">${icon('award', { size: 13 })} Claim your look</a>
      </div>` : isRegionUnlocked(app, 5) ? `<div class="journey-campaign-banner">
        ${icon('sparkles', { size: 18 })}<div><strong>The sealed Vault is open.</strong><span>Two new bosses wait below the celestial hall. Clear both to finish the campaign.</span></div>
      </div>` : `<div class="journey-campaign-banner muted">
        ${icon('lock', { size: 16 })}<div><strong>The Vault is still sealed.</strong><span>Clear the Astral Sovereign in Chapter V to open the lost chapter.</span></div>
      </div>`}

      <div class="journey-regions">
        ${REGIONS.map((region, index) => regionMarkup(region, index, app)).join('')}
      </div>

      <section class="card pad journey-note">
        <div>
          <h3>${icon('shield', { size: 15 })} Rules of the road</h3>
          <p class="small muted">Encounters unlock in order. A cleared encounter stays open for replay, and your best star rank is kept. Boss oaths and move limits are checked from the move history and the final position, so a win that misses a condition does not clear that encounter. Hints and takebacks cost a star. There are no timers, continues or purchases.</p>
        </div>
        <a class="btn btn-outline" href="#/armory">${icon('award', { size: 15 })} See what bosses unlock</a>
      </section>
    `;

    bind();
  },

  destroy() {
    destroyed = true;
    rootEl = null;
    appRef = null;
  }
};

function regionMarkup(region, index, app) {
  const unlocked = isRegionUnlocked(app, index);
  const cleared = regionCleared(app, region);
  const bossCleared = region.missions.every((mission) => Boolean(entryFor(app, mission.id)));
  return `
    <article class="region-card ${unlocked ? '' : 'locked'} ${bossCleared ? 'cleared' : ''}" style="--region-surface:linear-gradient(145deg, ${region.palette[0]}, ${region.palette[1]}); --region-accent:${region.accent}">
      <div class="region-rail" aria-hidden="true"></div>
      <header class="region-head">
        <div class="region-sigil">${region.numeral}<span>${regionSigil(index)}</span></div>
        <div class="region-copy">
          <span class="region-kicker">${escapeHtml(region.kicker)}</span>
          <h3>${escapeHtml(region.name)}</h3>
          <p>${escapeHtml(region.blurb)}</p>
          <div class="region-meta">
            <span>${icon('cpu', { size: 12 })} ${escapeHtml(region.levels)}</span>
            <span>${icon('flag', { size: 12 })} ${cleared}/${region.missions.length} cleared</span>
            ${bossCleared ? `<span class="badge badge-gold">${icon('check', { size: 11 })} Chapter complete</span>` : ''}
          </div>
        </div>
        ${!unlocked ? `<div class="region-lock">${icon('lock', { size: 18 })}<span>Clear the previous chapter</span></div>` : `<div class="region-count"><strong>${region.numeral}</strong><small>chapter</small></div>`}
      </header>
      <div class="region-missions">
        ${region.missions.map((mission, missionIndex) => missionMarkup(region, mission, missionIndex, app, unlocked)).join('')}
      </div>
    </article>`;
}

function regionSigil(index) {
  const names = ['wN', 'bK', 'bQ', 'bN', 'wQ', 'wK'];
  return `<img src="assets/pieces/cburnett/${names[index]}.svg" alt="">`;
}

function missionMarkup(region, mission, index, app, regionUnlocked) {
  const open = regionUnlocked && isMissionUnlocked(app, region, mission);
  const entry = entryFor(app, mission.id);
  const stars = entry?.stars || 0;
  const boss = mission.kind === 'boss';
  const state = entry ? 'cleared' : open ? 'open' : 'locked';
  return `<button type="button" class="mission-node ${state} ${boss ? 'boss' : ''}" data-region="${region.id}" data-mission="${mission.id}" ${open ? '' : 'disabled'} aria-label="${escapeHtml(mission.name)}${open ? '' : ' — locked'}">
    <span class="mission-index">${boss ? icon('crown', { size: 15 }) : String(index + 1).padStart(2, '0')}</span>
    <span class="mission-body">
      <span class="mission-kind">${boss ? 'Boss encounter' : 'Encounter'} · ${escapeHtml(levelNameFor(mission.level))}</span>
      <strong>${escapeHtml(mission.name)}</strong>
      <small>${mission.oath ? escapeHtml(OATHS[mission.oath].short) : escapeHtml(boss ? 'Unique conditions' : 'Win the game')}</small>
    </span>
    <span class="mission-stars" aria-label="${stars} of 3 stars">${entry ? starsMarkup(stars) : open ? `${icon('play', { size: 13 })}<em>Begin</em>` : icon('lock', { size: 13 })}</span>
  </button>`;
}

function starsMarkup(stars) {
  return [0, 1, 2].map((i) => `<i class="${i < stars ? 'on' : ''}">★</i>`).join('');
}

function bind() {
  rootEl.querySelector('.journey-regions').addEventListener('click', (event) => {
    const button = event.target.closest('[data-mission]');
    if (!button || button.disabled) return;
    const region = REGIONS.find((entry) => entry.id === button.dataset.region);
    const mission = region?.missions.find((entry) => entry.id === button.dataset.mission);
    if (!region || !mission) return;
    openBriefing(region, mission);
  });
}

function openBriefing(region, mission) {
  if (!appRef) return;
  const entry = entryFor(appRef, mission.id);
  const level = LEVELS.find((item) => item.id === mission.level);
  const oath = mission.oath ? OATHS[mission.oath] : null;
  const body = `
    <div class="mission-brief">
      <div class="mission-brief-head">
        <span class="badge ${mission.kind === 'boss' ? 'badge-gold' : 'badge-accent'}">${mission.kind === 'boss' ? icon('crown', { size: 12 }) : icon('swords', { size: 12 })} ${mission.kind === 'boss' ? 'Boss' : 'Encounter'}</span>
        <span class="badge badge-outline">${escapeHtml(region.name)}</span>
        ${entry ? `<span class="badge badge-gold">${starsMarkup(entry.stars)} recorded</span>` : ''}
      </div>
      <h3 class="display">${escapeHtml(mission.name)}</h3>
      <p class="lead" style="font-size:13.5px">${escapeHtml(mission.blurb)}</p>
      <div class="mission-facts">
        <div><span>Opponent</span><strong>${escapeHtml(level?.name || mission.level)}</strong><small>≈${level?.elo || '—'} target strength</small></div>
        <div><span>You play</span><strong>White</strong><small>You move first</small></div>
        <div><span>Dossier</span><strong>${escapeHtml(mission.style || 'A rising test')}</strong><small>${mission.kind === 'boss' ? 'A real opponent, a real condition' : 'Standard chess'}</small></div>
      </div>
      <div class="mission-oaths">
        <p class="label">Conditions to clear</p>
        <ul>
          <li class="met">${icon('check-circle', { size: 15 })} Win the game.</li>
          ${oath ? `<li>${icon('shield', { size: 15 })} <b>${escapeHtml(oath.label)}.</b> ${escapeHtml(oath.detail)}</li>` : ''}
          ${mission.maxMoves ? `<li>${icon('clock', { size: 15 })} Finish within ${mission.maxMoves} of your moves.</li>` : ''}
          ${mission.noHints ? `<li>${icon('ban', { size: 15 })} Hints and takebacks are barred for this encounter.</li>` : ''}
        </ul>
      </div>
      <p class="tiny faint">Stars: three for a clean win, two for a win with help, one for a win that misses a condition. Only a win that meets every condition clears that encounter. Your game is still saved normally.</p>
    </div>`;
  openModal({
    title: mission.kind === 'boss' ? 'Boss encounter' : 'Mission briefing',
    subtitle: region.name,
    body,
    wide: true,
    actions: [
      { label: 'Close', variant: 'btn-ghost' },
      {
        label: entry ? 'Replay encounter' : 'Begin encounter',
        variant: 'btn-gold',
        icon: 'play',
        onClick: () => {
          if (!appRef) return;
          appRef.pendingJourney = { regionId: region.id, missionId: mission.id };
          playSound('click');
          location.hash = `#/play?journey=${region.id}:${mission.id}`;
        }
      }
    ]
  });
}
