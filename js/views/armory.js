// The King's Armoury: a real 3D cosmetic studio. Every item can be equipped and persists.
import { icon } from '../icons.js';
import { escapeHtml } from '../utils.js';
import { toast, openModal } from '../ui.js';
import { playSound } from '../sound.js';
import { ChessBoard } from '../board.js';
import { boardThemeFor } from '../cosmetics.js';
import {
  CROWNS, FINISHES, ACCENTS, BOARDS, PRIMARY_COLORS, SECONDARY_COLORS,
  ensureCosmetics, equip, isUnlocked, requirementLabel,
  setColor, totalUnlocked, cosmeticProgress
} from '../cosmetics.js';

let rootEl = null;
let appRef = null;
let studio = null;
let destroyed = false;
let activeTab = 'crown';
let previewBoard = null;
let previewModal = null;
let offCosmetics = null;
let spin = true;

export default {
  async render(root, app) {
    rootEl = root;
    appRef = app;
    destroyed = false;
    activeTab = 'crown';
    spin = true;
    const c = ensureCosmetics(app);
    const unlockedCount = totalUnlocked(app);
    const total = CROWNS.length + FINISHES.length + ACCENTS.length + BOARDS.length;
    const progress = cosmeticProgress(app);

    root.innerHTML = `
      <section class="armory-hero">
        <div class="armory-hero-copy">
          <span class="eyebrow">${icon('sparkles', { size: 13 })} The royal collection</span>
          <h2 class="display">The King's <em>Armoury</em></h2>
          <p>Dress your king in the Royal Obsidian set. Turn the figure, change the metal, choose a crown, then take it to the board. Every piece is built from geometry in your browser.</p>
          <div class="row">
            <span class="badge badge-gold">${unlockedCount} / ${total} items earned</span>
            <span class="badge badge-outline">${progress.games} games · ${progress.tactics} tactics · ${progress.bosses} bosses</span>
          </div>
        </div>
        <div class="armory-hero-mark" aria-hidden="true">
          <img src="assets/pieces/cburnett/wK.svg" alt="">
          <span></span>
        </div>
      </section>

      <div class="armory-layout">
        <section class="armory-stage" aria-label="3D king preview">
          <div class="armory-stage-top">
            <span class="eyebrow">${icon('eye', { size: 12 })} Live figure</span>
            <span class="badge badge-outline" id="studio-mode-label">King close-up</span>
          </div>
          <div class="armory-canvas-host" id="king-studio"></div>
          <div class="armory-fallback hidden" id="armory-fallback">
            <img src="assets/pieces/cburnett/wK.svg" alt="King">
            <p>3D preview is unavailable in this browser. Your equipped set still applies in 3D games.</p>
          </div>
          <div class="armory-stage-controls">
            <button class="btn btn-sm btn-outline" id="studio-reset">${icon('rotate-ccw', { size: 14 })} Reset view</button>
            <button class="btn btn-sm btn-outline" id="studio-spin" aria-pressed="true">${icon('refresh', { size: 14 })} Auto-spin</button>
            <button class="btn btn-sm btn-outline" id="studio-parade">${icon('users', { size: 14 })} Show the set</button>
            <button class="btn btn-sm btn-gold" id="studio-board">${icon('grid', { size: 14 })} View on board</button>
          </div>
          <p class="armory-hint">${icon('hand', { size: 13 })} Drag to turn the king. Drag vertically to tilt.</p>
        </section>

        <aside class="armory-forge" aria-label="Cosmetic collection">
          <div class="armory-forge-head">
            <div>
              <span class="eyebrow">${icon('layers', { size: 12 })} Equipment</span>
              <h3>Your regalia</h3>
            </div>
            <span class="badge badge-gold" id="equip-badge">${escapeHtml(itemName('crown', c.crown))}</span>
          </div>
          <div class="armory-tabs" role="tablist" aria-label="Cosmetic categories">
            ${tabButton('crown', 'Crowns', 'award')}
            ${tabButton('finish', 'Finish', 'shield')}
            ${tabButton('accent', 'Metal', 'sparkles')}
            ${tabButton('board', 'Board', 'grid')}
            ${tabButton('colour', 'Colour', 'eye')}
          </div>
          <div class="armory-options" id="armory-options"></div>
        </aside>
      </div>

      <section class="card pad armory-foot">
        <div>
          <h3>${icon('info', { size: 15 })} How collecting works</h3>
          <p class="small muted">Every item unlocks from progress already saved in this browser: games, wins, analyses, tactics, endgame drills, levels, quest claims, season XP and journey bosses. There are no purchases, no loot boxes and no random drops. Equipped items save automatically and appear on the 3D board in Play.</p>
        </div>
        <a class="btn btn-gold" href="#/play">${icon('play', { size: 15 })} Take the set to the board</a>
      </section>
    `;

    renderOptions();
    bind();
    await mountStudio(app, c);
  },

  destroy() {
    destroyed = true;
    offCosmetics?.();
    offCosmetics = null;
    previewModal?.close();
    previewModal = null;
    studio?.destroy();
    studio = null;
    previewBoard?.destroy();
    previewBoard = null;
    rootEl = null;
    appRef = null;
  }
};

function tabButton(id, label, iconName) {
  return `<button type="button" class="armory-tab ${activeTab === id ? 'active' : ''}" data-armory-tab="${id}" role="tab" aria-selected="${activeTab === id}">${icon(iconName, { size: 13 })}<span>${label}</span></button>`;
}

function itemName(slot, id) {
  const list = { crown: CROWNS, finish: FINISHES, accent: ACCENTS, board: BOARDS }[slot];
  return list?.find((item) => item.id === id)?.name || 'Unknown';
}

async function mountStudio(app, c) {
  const host = rootEl?.querySelector('#king-studio');
  if (!host) return;
  try {
    const { KingStudio } = await import('../three/king-studio.js');
    if (destroyed) return;
    studio = new KingStudio(host, {
      config: studioConfig(c),
      quality: app.settings.visualQuality === 'low' ? 'medium' : 'high',
      reducedMotion: !app.settings.animation || Boolean(app.settings.reducedEffects) || prefersReducedMotion()
    });
    if (!spin) studio.setSpin(false);
  } catch (error) {
    console.warn('King studio could not start:', error);
    rootEl?.querySelector('#armory-fallback')?.classList.remove('hidden');
  }
}

function studioConfig(c) {
  return {
    crown: c.crown,
    finish: c.finish,
    accentColor: c.accentColor,
    primaryColor: c.primaryColor,
    secondaryColor: c.secondaryColor
  };
}

function updateStudio() {
  if (!studio || !appRef) return;
  const c = ensureCosmetics(appRef);
  studio.setConfig(studioConfig(c));
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

function renderOptions() {
  const host = rootEl?.querySelector('#armory-options');
  if (!host || !appRef) return;
  const c = ensureCosmetics(appRef);
  rootEl.querySelectorAll('[data-armory-tab]').forEach((tab) => {
    const active = tab.dataset.armoryTab === activeTab;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  if (activeTab === 'colour') {
    host.innerHTML = colourPanel(c);
    bindColours();
    return;
  }
  const config = {
    crown: { list: CROWNS, slot: 'crown', label: 'Crown', art: 'crown' },
    finish: { list: FINISHES, slot: 'finish', label: 'Armour finish' },
    accent: { list: ACCENTS, slot: 'accent', label: 'Metallic detail' },
    board: { list: BOARDS, slot: 'board', label: '3D board skin' }
  }[activeTab];
  if (!config) return;
  host.innerHTML = `
    <p class="armory-tab-note">${activeTab === 'board' ? 'Applies to the 3D board in Play. Your 2D board stays in Settings.' : 'Shown live on the figure and on your king in 3D games.'}</p>
    <div class="armory-items">
      ${config.list.map((item) => {
        const unlocked = isUnlocked(item, appRef);
        const equipped = c[config.slot] === item.id;
        return `<button type="button" class="armory-item ${equipped ? 'equipped' : ''} ${unlocked ? '' : 'locked'}" data-item="${item.id}" data-slot="${config.slot}" ${unlocked ? '' : 'aria-disabled="true"'}>
          ${item.id.startsWith('crown') ? crownGlyph(item.id, item.color) : item.id.startsWith('crown-') ? '' : ''}
          <span class="armory-item-body">
            <strong>${escapeHtml(item.name)}</strong>
            <small>${escapeHtml(item.note)}</small>
          </span>
          <span class="armory-item-state">${equipped ? `${icon('check', { size: 12 })} Equipped` : unlocked ? 'Equip' : `${icon('lock', { size: 12 })} ${escapeHtml(requirementLabel(item))}`}</span>
        </button>`;
      }).join('')}
    </div>`;
  host.querySelectorAll('[data-item]').forEach((button) => {
    button.addEventListener('click', () => {
      const result = equip(appRef, button.dataset.slot, button.dataset.item);
      if (!result.ok) {
        toast(`Locked: ${escapeHtml(result.message)}.`, 'info', { timeout: 3200 });
        return;
      }
      playSound('click');
      toast(`<strong>${escapeHtml(result.item.name)}</strong> equipped.`, 'success', { timeout: 2400 });
      updateStudio();
      syncBadges();
      renderOptions();
    });
  });
}

function crownGlyph(id, color) {
  const tone = { 'crown-iron': 'silver', 'crown-obsidian': 'obsidian', 'crown-ember': 'ember', 'crown-frost': 'frost', 'crown-celestial': 'gold' }[id] || 'gold';
  return `<span class="crown-glyph ${tone}" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></span>`;
}

function colourPanel(c) {
  return `
    <p class="armory-tab-note">Choose the ivory and obsidian of your set. Colours apply to the 3D board immediately.</p>
    <div class="armory-colour-block">
      <span class="label">Your pieces</span>
      <div class="armory-swatches">
        ${PRIMARY_COLORS.map((item) => `<button type="button" class="colour-swatch ${c.primary === item.id ? 'selected' : ''}" data-colour="primary" data-value="${item.id}" title="${item.name}" aria-pressed="${c.primary === item.id}"><i style="background:${item.color}"></i><span>${item.name}</span></button>`).join('')}
      </div>
    </div>
    <div class="armory-colour-block">
      <span class="label">Opponent pieces</span>
      <div class="armory-swatches">
        ${SECONDARY_COLORS.map((item) => `<button type="button" class="colour-swatch ${c.secondary === item.id ? 'selected' : ''}" data-colour="secondary" data-value="${item.id}" title="${item.name}" aria-pressed="${c.secondary === item.id}"><i style="background:${item.color}"></i><span>${item.name}</span></button>`).join('')}
      </div>
    </div>
    <div class="armory-colour-note">${icon('alert-circle', { size: 14 })} Colours never change chess rules or the engine. They only change the render.</div>`;
}

function bindColours() {
  rootEl.querySelectorAll('[data-colour]').forEach((button) => {
    button.addEventListener('click', () => {
      setColor(appRef, button.dataset.colour, button.dataset.value);
      playSound('click');
      updateStudio();
      rootEl.querySelectorAll('[data-colour]').forEach((swatch) => {
        const selected = swatch.dataset.colour === button.dataset.colour && swatch.dataset.value === button.dataset.value;
        swatch.classList.toggle('selected', selected);
        swatch.setAttribute('aria-pressed', String(selected));
      });
    });
  });
}

function syncBadges() {
  if (!appRef || !rootEl) return;
  const c = ensureCosmetics(appRef);
  const badge = rootEl.querySelector('#equip-badge');
  if (badge) badge.textContent = itemName('crown', c.crown);
  const total = CROWNS.length + FINISHES.length + ACCENTS.length + BOARDS.length;
  const hero = rootEl.querySelector('.armory-hero .badge-gold');
  if (hero) hero.textContent = `${totalUnlocked(appRef)} / ${total} items earned`;
}

function bind() {
  rootEl.querySelector('.armory-tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-armory-tab]');
    if (!tab) return;
    activeTab = tab.dataset.armoryTab;
    renderOptions();
  });
  rootEl.querySelector('#studio-reset')?.addEventListener('click', () => {
    studio?.resetView();
    playSound('click');
  });
  rootEl.querySelector('#studio-spin')?.addEventListener('click', (event) => {
    spin = !spin;
    studio?.setSpin(spin);
    event.currentTarget.setAttribute('aria-pressed', String(spin));
    event.currentTarget.classList.toggle('btn-gold', spin);
    event.currentTarget.classList.toggle('btn-outline', !spin);
  });
  rootEl.querySelector('#studio-parade')?.addEventListener('click', (event) => {
    const parade = !event.currentTarget.dataset.parade || event.currentTarget.dataset.parade === 'false';
    event.currentTarget.dataset.parade = String(parade);
    studio?.setMode(parade ? 'parade' : 'king');
    event.currentTarget.innerHTML = parade
      ? `${icon('award', { size: 14 })} Show the king`
      : `${icon('users', { size: 14 })} Show the set`;
    const label = rootEl.querySelector('#studio-mode-label');
    if (label) label.textContent = parade ? 'Royal Obsidian set' : 'King close-up';
    playSound('click');
  });
  rootEl.querySelector('#studio-board')?.addEventListener('click', () => openBoardPreview());
  offCosmetics?.();
  offCosmetics = appRef.events.on('cosmetics:changed', () => {
    updateStudio();
    syncBadges();
  });
}

function openBoardPreview() {
  if (!appRef) return;
  const wrapper = document.createElement('div');
  const c = ensureCosmetics(appRef);
  wrapper.innerHTML = `
    <div class="armory-preview">
      <div class="armory-preview-board" id="armory-preview-board"></div>
      <div class="armory-preview-meta">
        <span class="badge badge-gold">${escapeHtml(itemName('board', c.board))}</span>
        <span class="badge badge-outline">${escapeHtml(itemName('crown', c.crown))}</span>
        <span class="badge badge-outline">${escapeHtml(itemName('accent', c.accent))}</span>
      </div>
      <p class="tiny faint">This is the live 3D renderer. The preview is read-only; the full board in Play keeps every rule and drag move.</p>
    </div>`;
  previewModal = openModal({
    title: 'Your set on the board',
    subtitle: 'Royal Obsidian · quality follows your visual settings',
    body: wrapper,
    wide: true,
    actions: [{ label: 'Back to the armoury', variant: 'btn-primary' }],
    onMount: (node) => {
      const host = node.querySelector('#armory-preview-board');
      previewBoard = new ChessBoard(host, {
        fen: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1 w - - 0 9',
        theme: appRef.settings.boardTheme,
        theme3d: boardThemeFor(appRef),
        pieceSet: appRef.settings.pieceSet,
        showCoords: false,
        animation: appRef.settings.animation,
        interactive: false,
        renderer3d: true,
        quality3d: appRef.settings.visualQuality || 'high',
        cosmetics: c
      });
    },
    onClose: () => {
      previewBoard?.destroy();
      previewBoard = null;
      previewModal = null;
    }
  });
}
