// Short, skippable checkmate cinematic. Pure DOM and CSS: no chess state is touched.
import { escapeHtml } from './utils.js';
import { CROWNS } from './cosmetics.js';

let active = null;

export function shouldPlayCinematic(app) {
  if (!app?.settings) return false;
  if (app.settings.cinematics === false) return false;
  if (app.settings.reducedEffects) return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches && app.settings.respectReducedMotion !== false) return false;
  return true;
}

/**
 * Show the finish overlay. Calls onDone once, whether it ends or is skipped.
 */
export function playCheckmateCinematic({ app, end, playerColor, mode = 'ai' }) {
  if (!shouldPlayCinematic(app) || active) {
    return Promise.resolve();
  }
  const winner = end?.winner === 'w' ? 'w' : 'b';
  const won = mode === 'local' ? true : winner === playerColor;
  const set = app.settings?.pieceSet || 'cburnett';
  const cosmetics = app.state?.cosmetics || {};
  const crown = CROWNS.find((item) => item.id === cosmetics.crown) || CROWNS[0];
  const accent = cosmetics.accentColor || '#d8b477';
  const overlay = document.createElement('div');
  overlay.className = `cinematic cine-${crown.id}`;
  overlay.style.setProperty('--cine-accent', accent);
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Checkmate');
  const dust = Array.from({ length: 26 }, (_, i) => {
    const left = 8 + Math.random() * 84;
    const delay = Math.random() * 1.1;
    const duration = 1.7 + Math.random() * 1.4;
    const size = 2 + Math.random() * 4;
    return `<i style="--x:${left}%;--delay:${delay}s;--dur:${duration}s;--size:${size}px"></i>`;
  }).join('');
  overlay.innerHTML = `
    <div class="cine-vignette"></div>
    <div class="cine-rays" aria-hidden="true"></div>
    <div class="cine-dust" aria-hidden="true">${dust}</div>
    <div class="cine-stage">
      <div class="cine-crown" aria-hidden="true"></div>
      <span class="cine-regalia">${escapeHtml(crown.name)}</span>
      <img class="cine-king winner" src="assets/pieces/${set}/${winner}K.svg" alt="${winner === 'w' ? 'White' : 'Black'} king">
      <img class="cine-king fallen" src="assets/pieces/${set}/${winner === 'w' ? 'b' : 'w'}K.svg" alt="">
      <p class="cine-kicker">${won ? 'The crown is yours' : 'The crown is lost'}</p>
      <h2 class="cine-title">Checkmate</h2>
      <p class="cine-sub">${escapeHtml(mode === 'local' ? `${winner === 'w' ? 'White' : 'Black'} wins the game.` : won ? 'You delivered the final blow.' : 'The board has spoken. Study it, then return.')}</p>
    </div>
    <button type="button" class="btn btn-sm cine-skip">Skip cinematic</button>
  `;
  document.body.append(overlay);
  document.body.classList.add('cine-open');
  active = overlay;

  return new Promise((resolve) => {
    let finished = false;
    let timer = 0;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      overlay.classList.add('leaving');
      setTimeout(() => {
        overlay.remove();
        document.body.classList.remove('cine-open');
        active = null;
        resolve();
      }, 280);
    };
    const onKey = (event) => {
      if (event.key === 'Tab') {
        event.preventDefault();
        overlay.querySelector('.cine-skip')?.focus({ preventScroll: true });
        return;
      }
      if (event.key === 'Escape' || event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        finish();
      }
    };
    document.addEventListener('keydown', onKey);
    overlay.addEventListener('click', (event) => {
      // A click anywhere may skip; explicit button gets focus first.
      if (event.target.closest('.cine-skip') || event.target === overlay) finish();
    });
    overlay.querySelector('.cine-skip')?.focus({ preventScroll: true });
    timer = setTimeout(finish, 4200);
  });
}

export function cancelCinematic() {
  if (!active) return;
  active.classList.add('leaving');
  setTimeout(() => {
    active?.remove();
    document.body.classList.remove('cine-open');
    active = null;
  }, 200);
}
