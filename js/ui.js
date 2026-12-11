// Shared UI primitives: toasts, modals, page header, empty states.
import { icon } from './icons.js';
import { $, el } from './utils.js';

let modalCount = 0;
let toastId = 0;

/* ---------------- toasts ---------------- */
export function toast(message, type = 'success', { timeout = 3400, title = '' } = {}) {
  const stack = $('#toasts');
  if (!stack) return;
  const icons = { success: 'check-circle', error: 'alert-circle', warn: 'alert-triangle', info: 'info' };
  const node = el('div', { class: 'toast', 'data-type': type, role: 'status' });
  node.innerHTML = `${icon(icons[type] || 'info', { size: 17 })}<div>${title ? `<strong style="display:block;font-size:12px;margin-bottom:1px">${title}</strong>` : ''}<span>${message}</span></div>`;
  node.dataset.id = String(++toastId);
  stack.append(node);
  const remove = () => {
    node.classList.add('leaving');
    setTimeout(() => node.remove(), 260);
  };
  node.addEventListener('click', remove);
  setTimeout(remove, timeout);
  return node;
}

/* ---------------- modal ---------------- */
export function openModal({ title = '', subtitle = '', body = '', actions = [], wide = false, className = '', closable = true, onClose = null, onMount = null } = {}) {
  const root = $('#modal-root');
  if (!root) return { close() {} };
  const backdrop = el('div', { class: 'modal-backdrop' });
  const modal = el('div', { class: `modal ${wide ? 'wide' : ''} ${className}`.trim(), role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
  const head = el('div', { class: 'modal-head' });
  head.innerHTML = `<div>${title ? `<h2>${title}</h2>` : ''}${subtitle ? `<p>${subtitle}</p>` : ''}</div>`;
  if (closable) {
    const closeBtn = el('button', { class: 'icon-btn modal-close', type: 'button', 'aria-label': 'Close dialog', html: icon('x') });
    closeBtn.addEventListener('click', () => close());
    head.append(closeBtn);
  }
  const bodyWrap = el('div', { class: 'modal-body' });
  if (body instanceof Node) bodyWrap.append(body);
  else bodyWrap.innerHTML = body || '';

  const foot = el('div', { class: 'modal-foot' });
  const close = (value) => {
    if (!backdrop.isConnected) return;
    backdrop.remove();
    modalCount = Math.max(0, modalCount - 1);
    if (modalCount === 0) {
      document.body.classList.remove('no-scroll');
      document.removeEventListener('keydown', onKey);
    }
    onClose?.(value);
  };
  actions.forEach((action) => {
    const btn = el('button', { class: `btn ${action.variant || 'btn-outline'}`, type: 'button' });
    btn.innerHTML = `${action.icon ? icon(action.icon, { size: 15 }) : ''}<span></span>`;
    btn.querySelector('span').textContent = action.label;
    btn.addEventListener('click', async () => {
      if (action.onClick) {
        const result = await action.onClick({ close, modal });
        if (result === false) return;
      }
      if (action.keepOpen !== true) close(action.value);
    });
    foot.append(btn);
  });
  if (actions.length) modal.append(head, bodyWrap, foot);
  else modal.append(head, bodyWrap);

  const onKey = (event) => {
    if (event.key === 'Escape' && closable) { event.preventDefault(); close(); }
    if (event.key !== 'Tab') return;
    const focusable = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  document.addEventListener('keydown', onKey);
  backdrop.addEventListener('mousedown', (event) => {
    if (event.target === backdrop && closable) close();
  });
  backdrop.append(modal);
  root.append(backdrop);
  modalCount += 1;
  document.body.classList.add('no-scroll');
  onMount?.(modal, close);
  setTimeout(() => {
    const auto = modal.querySelector('[data-autofocus]');
    (auto || modal.querySelector('input, textarea, button:not(.modal-close)'))?.focus();
  }, 30);
  return { close, modal, backdrop };
}

export function confirmDialog({ title = 'Are you sure?', message = '', confirmText = 'Confirm', cancelText = 'Cancel', danger = false } = {}) {
  return new Promise((resolve) => {
    let answered = false;
    const { close } = openModal({
      title,
      body: `<p class="lead" style="font-size:13.5px">${message}</p>`,
      actions: [
        { label: cancelText, variant: 'btn-ghost', value: false, onClick: () => { answered = true; resolve(false); } },
        { label: confirmText, variant: danger ? 'btn-danger' : 'btn-primary', value: true, onClick: () => { answered = true; resolve(true); } }
      ],
      onClose: () => { if (!answered) resolve(false); }
    });
    void close;
  });
}

export function promptDialog({ title = 'Enter text', label = '', value = '', placeholder = '', multiline = false, confirmText = 'Save', cancelText = 'Cancel' } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const id = `prompt-${Date.now()}`;
    const body = `
      <div class="field">
        ${label ? `<label for="${id}">${label}</label>` : ''}
        ${multiline
          ? `<textarea class="textarea" id="${id}" placeholder="${placeholder}">${String(value).replace(/</g, '&lt;')}</textarea>`
          : `<input class="input" id="${id}" value="${String(value).replace(/"/g, '&quot;')}" placeholder="${placeholder}">`}
      </div>`;
    const modal = openModal({
      title,
      body,
      actions: [
        { label: cancelText, variant: 'btn-ghost', onClick: () => { settled = true; resolve(null); } },
        {
          label: confirmText,
          variant: 'btn-primary',
          onClick: ({ modal }) => {
            const field = modal.querySelector(`#${id}`);
            settled = true;
            resolve(field?.value?.trim() || null);
          }
        }
      ],
      onClose: () => { if (!settled) resolve(null); }
    });
    setTimeout(() => modal.modal.querySelector(`#${id}`)?.focus(), 40);
  });
}

/* ---------------- page header ---------------- */
export function setPage(title, subtitle = '') {
  const titleEl = $('#page-title');
  const subEl = $('#page-subtitle');
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = subtitle;
  document.title = `${title} · GAMBIT Chess Academy`;
}

/* ---------------- reusable markup ---------------- */
export function emptyState({ iconName = 'sparkles', title = 'Nothing here yet', text = '', action = '' } = {}) {
  return `<div class="empty">
    <div class="empty-icon">${icon(iconName, { size: 24 })}</div>
    <h3>${title}</h3>
    ${text ? `<p>${text}</p>` : ''}
    ${action}
  </div>`;
}

export function statCard({ label, value, sub = '', iconName = 'chart', tone = '' }) {
  return `<div class="card stat-card">
    <div class="stat-label">${icon(iconName, { size: 13 })}<span>${label}</span></div>
    <div class="stat-value ${tone}">${value}</div>
    ${sub ? `<div class="stat-sub">${sub}</div>` : ''}
  </div>`;
}

export function sectionHead(title, subtitle = '', action = '') {
  return `<div class="section-head">
    <div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
    ${action}
  </div>`;
}

export function spinner(label = 'Loading…') {
  return `<div class="loading-state"><span class="spinner"></span><span>${label}</span></div>`;
}

export function skeleton(rows = 3) {
  return `<div class="skeleton-stack">${Array.from({ length: rows }, () => '<div class="skeleton-line"></div>').join('')}</div>`;
}

/* ---------------- shell interactions ---------------- */
export function initShell() {
  const sidebar = $('#sidebar');
  const scrim = $('#scrim');
  const menuBtn = $('#menu-btn');
  const closeMenu = () => {
    sidebar?.classList.remove('open');
    scrim?.setAttribute('hidden', '');
    menuBtn?.setAttribute('aria-expanded', 'false');
  };
  const openMenu = () => {
    sidebar?.classList.add('open');
    scrim?.removeAttribute('hidden');
    menuBtn?.setAttribute('aria-expanded', 'true');
  };
  menuBtn?.addEventListener('click', () => {
    if (sidebar?.classList.contains('open')) closeMenu();
    else openMenu();
  });
  scrim?.addEventListener('click', closeMenu);
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeMenu(); });
  document.querySelectorAll('.nav a, .mobile-nav a, .brand').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });
  // Resume audio on the first gesture.
  const warm = () => { import('./sound.js').then((m) => m.warmAudio()).catch(() => {}); document.removeEventListener('pointerdown', warm); };
  document.addEventListener('pointerdown', warm, { once: true });
  return { closeMenu, openMenu };
}
