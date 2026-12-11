// Interactive SVG-piece chessboard. Rules live in chess.js; this class only draws and emits moves.
import { FILES, parseFenBoard, squareToXY } from './utils.js';

const PIECE_SRC = (set, color, type) => `assets/pieces/${set}/${color}${type.toUpperCase()}.svg`;

export class ChessBoard {
  constructor(container, options = {}) {
    if (!container) throw new Error('ChessBoard needs a container element');
    this.container = container;
    this.options = {
      orientation: options.orientation === 'black' || options.orientation === 'b' ? 'black' : 'white',
      interactive: true,
      theme: 'wood',
      pieceSet: 'cburnett',
      showCoords: true,
      animation: true,
      renderer3d: Boolean(options.renderer3d),
      theme3d: options.theme3d || 'obsidian',
      quality3d: options.quality3d || 'medium',
      reducedEffects: Boolean(options.reducedEffects),
      cosmetics: options.cosmetics || {},
      movesFor: () => [],
      onMove: () => {},
      onSelect: null,
      onSound: null,
      ...options
    };
    this.fen = options.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    this.position = {};
    this.lastMove = null;
    this.checkSquare = null;
    this.selected = null;
    this.targets = [];
    this.arrows = [];
    this.coachSquares = [];
    this.focusSquare = null;
    this.animations = {};
    this._shapecache = null;
    this._drag = null;
    this._promo = null;
    this._silentRender = false;
    this.build();
    this.setPosition(this.fen, { animate: false });
  }

  build() {
    this.container.classList.add('chessboard');
    this.container.innerHTML = '';
    this.container.setAttribute('data-board-theme', this.options.theme);
    this.container.setAttribute('data-piece-set', this.options.pieceSet);
    this.container.setAttribute('data-interactive', String(this.options.interactive));
    this.container.setAttribute('role', 'group');
    this.container.tabIndex = 0;
    this.container.setAttribute('aria-label', 'Chess board. Use the arrow keys to move the cursor, Enter or Space to select and move, and Escape to cancel.');

    this.squareLayer = document.createElement('div');
    this.squareLayer.className = 'board-grid';
    this.pieceLayer = document.createElement('div');
    this.pieceLayer.className = 'board-pieces';
    this.arrowLayer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.arrowLayer.setAttribute('class', 'board-arrows');
    this.arrowLayer.setAttribute('viewBox', '0 0 100 100');
    this.arrowLayer.setAttribute('preserveAspectRatio', 'none');
    this.arrowLayer.setAttribute('aria-hidden', 'true');

    this.container.append(this.squareLayer, this.pieceLayer, this.arrowLayer);
    this.renderSquares();
    this.bindEvents();
    if (this.options.renderer3d) this.enable3D();
  }

  setOptions(next = {}) {
    Object.assign(this.options, next);
    this.container.setAttribute('data-interactive', String(this.options.interactive));
    this.container.classList.toggle('no-anim', !this.options.animation);
    this.renderSquares();
    this.renderPieces({ animate: false });
  }

  /* ---------------- position ---------------- */

  setPosition(fen, { lastMove = null, checkSquare = null, animate = true, silent = false } = {}) {
    const previous = this.position;
    this.fen = fen || this.fen;
    this.position = parseFenBoard(this.fen);
    this.lastMove = lastMove;
    this.checkSquare = checkSquare;
    this.selected = null;
    this.targets = [];
    this.animations = {};
    this._silentRender = silent;
    if (this.options.interactive && (!this.focusSquare || !this.position[this.focusSquare]) && !Object.keys(previous).length) {
      this.focusSquare = this.fen.split(' ')[1] === 'b' ? 'e7' : 'e2';
    }

    if (animate && this.options.animation && lastMove) {
      const moved = previous[lastMove.from];
      if (moved) {
        this.animations[lastMove.to] = squareToXY(lastMove.from);
      }
      if (moved && moved.type === 'k') {
        const fromFile = FILES.indexOf(lastMove.from[0]);
        const toFile = FILES.indexOf(lastMove.to[0]);
        if (Math.abs(fromFile - toFile) === 2) {
          const rank = lastMove.to[1];
          const rookFrom = `${toFile > fromFile ? 'h' : 'a'}${rank}`;
          const rookTo = `${toFile > fromFile ? 'f' : 'd'}${rank}`;
          if (previous[rookFrom]?.type === 'r') this.animations[rookTo] = squareToXY(rookFrom);
        }
      }
    }

    this.renderSquares();
    this.renderPieces({ animate });
    this.drawArrows();
    this._sync3d?.();
  }

  getPiece(square) { return this.position[square] || null; }
  getPosition() { return this.position; }

  setOrientation(orientation) {
    this.options.orientation = orientation === 'black' ? 'black' : 'white';
    this.renderSquares();
    this.renderPieces({ animate: false });
    this.drawArrows();
    this._sync3d?.();
  }

  flip() {
    this.setOrientation(this.options.orientation === 'white' ? 'black' : 'white');
  }

  setInteractive(value) {
    this.options.interactive = Boolean(value);
    this.container.setAttribute('data-interactive', String(this.options.interactive));
    if (!this.options.interactive) this.clearSelection();
    this.renderMovable();
  }

  setTheme(theme) {
    this.options.theme = theme;
    this.container.setAttribute('data-board-theme', theme);
  }

  setPieceSet(set) {
    this.options.pieceSet = set;
    this.renderPieces({ animate: false });
  }

  setShowCoords(value) {
    this.options.showCoords = Boolean(value);
    this.renderSquares();
  }

  setAnimation(value) {
    this.options.animation = Boolean(value);
    this.container.classList.toggle('no-anim', !value);
  }

  setLastMove(move) {
    this.lastMove = move;
    this.renderSquares();
  }

  setCheck(square) {
    this.checkSquare = square;
    this.renderSquares();
  }

  setArrows(arrows = []) {
    this.arrows = arrows.filter((a) => a && a.from && a.to);
    this.drawArrows();
    this._sync3d?.();
  }

  coachHint(squares = [], arrows = []) {
    this.coachSquares = squares;
    this.setArrows(arrows);
    this.renderSquares();
  }

  clearHints() {
    this.coachSquares = [];
    this.setArrows([]);
    this.renderSquares();
  }

  /* ---------------- selection ---------------- */

  select(square) {
    const moves = this.options.movesFor(square) || [];
    if (!moves.length) return false;
    this.selected = square;
    this.targets = moves.map((move) => ({ to: move.to, capture: Boolean(move.captured) || Boolean(this.position[move.to]), promotion: move.promotion }));
    this.renderSquares();
    this.renderMovable();
    this.options.onSelect?.(square, moves);
    this._sync3d?.();
    return true;
  }

  clearSelection() {
    this.selected = null;
    this.targets = [];
    this.renderSquares();
    this.renderMovable();
    this._sync3d?.();
  }

  /* ---------------- render ---------------- */

  visualCoords(square) {
    const { x, y } = squareToXY(square);
    return this.options.orientation === 'white' ? { vx: x, vy: y } : { vx: 7 - x, vy: 7 - y };
  }

  renderSquares() {
    const white = this.options.orientation === 'white';
    const files = white ? FILES : [...FILES].reverse();
    const ranks = white ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
    const frag = document.createDocumentFragment();
    const targetMap = new Map(this.targets.map((t) => [t.to, t]));

    ranks.forEach((rank, rowIndex) => {
      files.forEach((file, colIndex) => {
        const square = `${file}${rank}`;
        const light = (FILES.indexOf(file) + rank) % 2 === 1;
        const div = document.createElement('div');
        div.className = `square ${light ? 'light' : 'dark'}`;
        div.dataset.square = square;
        if (this.lastMove && (square === this.lastMove.from || square === this.lastMove.to)) div.classList.add('last-move');
        if (square === this.selected) div.classList.add('selected');
        if (square === this.focusSquare) div.classList.add('keyboard-focus');
        if (square === this.checkSquare) div.classList.add('check');
        if (this.coachSquares.includes(square)) div.classList.add('coach-highlight');
        const target = targetMap.get(square);
        if (target) {
          div.classList.add('legal-target');
          if (target.capture) div.classList.add('occupied');
        }
        if (this.options.showCoords) {
          if (rowIndex === 7) {
            const f = document.createElement('span');
            f.className = 'coord file';
            f.textContent = file;
            div.append(f);
          }
          if (colIndex === 0) {
            const r = document.createElement('span');
            r.className = 'coord rank';
            r.textContent = rank;
            div.append(r);
          }
        }
        frag.append(div);
      });
    });
    this.squareLayer.replaceChildren(frag);
    this.renderMovable();
  }

  renderMovable() {
    if (!this.options.interactive) return;
    this.squareLayer.querySelectorAll('.square.movable').forEach((sq) => sq.classList.remove('movable'));
    for (const [square, piece] of Object.entries(this.position)) {
      if (!piece || piece.color !== this._moverColor()) continue;
      const moves = this.options.movesFor(square) || [];
      if (moves.length) this.squareLayer.querySelector(`[data-square="${square}"]`)?.classList.add('movable');
    }
  }

  _moverColor() {
    return this.fen.split(' ')[1] === 'b' ? 'b' : 'w';
  }

  renderPieces({ animate = true } = {}) {
    const frag = document.createDocumentFragment();
    const moveColor = this._moverColor();
    for (const [square, piece] of Object.entries(this.position)) {
      const img = document.createElement('img');
      const node = document.createElement('div');
      node.className = 'piece';
      node.dataset.square = square;
      node.dataset.color = piece.color;
      node.dataset.piece = piece.type;
      if (this.options.interactive && piece.color === moveColor) node.classList.add('movable');
      img.src = PIECE_SRC(this.options.pieceSet, piece.color, piece.type);
      img.alt = `${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}`;
      img.draggable = false;
      node.append(img);

      const pos = this.visualCoords(square);
      const slide = animate && this.options.animation ? this.animations[square] : null;
      if (slide) {
        const fromPos = this.options.orientation === 'white' ? { vx: slide.x, vy: slide.y } : { vx: 7 - slide.x, vy: 7 - slide.y };
        node.style.left = `${fromPos.vx * 12.5}%`;
        node.style.top = `${fromPos.vy * 12.5}%`;
        node.style.transition = 'none';
        requestAnimationFrame(() => {
          node.style.transition = '';
          requestAnimationFrame(() => {
            node.style.left = `${pos.vx * 12.5}%`;
            node.style.top = `${pos.vy * 12.5}%`;
          });
        });
      } else {
        node.style.left = `${pos.vx * 12.5}%`;
        node.style.top = `${pos.vy * 12.5}%`;
      }
      frag.append(node);
    }
    this.pieceLayer.replaceChildren(frag);
  }

  drawArrows() {
    const NS = 'http://www.w3.org/2000/svg';
    this.arrowLayer.replaceChildren();
    const defs = document.createElementNS(NS, 'defs');
    this.arrowLayer.append(defs);
    for (const arrow of this.arrows) {
      const from = this.visualCoords(arrow.from);
      const to = this.visualCoords(arrow.to);
      let x1 = (from.vx + 0.5) * 12.5;
      let y1 = (from.vy + 0.5) * 12.5;
      let x2 = (to.vx + 0.5) * 12.5;
      let y2 = (to.vy + 0.5) * 12.5;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const startPad = 3.2;
      const headLen = 3.4;
      const headWidth = 4.2;
      const endX = x2 - ux * headLen;
      const endY = y2 - uy * headLen;
      const group = document.createElementNS(NS, 'g');
      group.setAttribute('class', `arrow-${arrow.color || 'accent'}`);
      const line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', String(x1 + ux * startPad));
      line.setAttribute('y1', String(y1 + uy * startPad));
      line.setAttribute('x2', String(endX));
      line.setAttribute('y2', String(endY));
      line.setAttribute('stroke-width', '2.2');
      line.setAttribute('opacity', arrow.opacity ?? 0.92);
      const head = document.createElementNS(NS, 'polygon');
      const bx = endX - ux * headLen;
      const by = endY - uy * headLen;
      head.setAttribute('points', `${x2},${y2} ${bx - uy * headWidth / 2},${by + ux * headWidth / 2} ${bx + uy * headWidth / 2},${by - ux * headWidth / 2}`);
      head.setAttribute('opacity', arrow.opacity ?? 0.92);
      group.append(line, head);
      this.arrowLayer.append(group);
    }
  }

  /* ---------------- input ---------------- */

  squareFromPoint(clientX, clientY) {
    if (this.board3d) return this.board3d.squareAtPoint(clientX, clientY);
    const rect = this.container.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    let col = Math.floor(((clientX - rect.left) / rect.width) * 8);
    let row = Math.floor(((clientY - rect.top) / rect.height) * 8);
    col = Math.max(0, Math.min(7, col));
    row = Math.max(0, Math.min(7, row));
    const white = this.options.orientation === 'white';
    const file = white ? FILES[col] : FILES[7 - col];
    const rank = white ? 8 - row : row + 1;
    return `${file}${rank}`;
  }

  bindEvents() {
    this._onDown = (event) => this.handlePointerDown(event);
    this._onMove = (event) => this.handlePointerMove(event);
    this._onUp = (event) => this.handlePointerUp(event);
    this._onCancel = () => this.cancelDrag();
    this._onContext = (event) => this.handleContextMenu(event);
    this._onKey = (event) => this.handleKeyDown(event);
    this.container.addEventListener('pointerdown', this._onDown);
    this.container.addEventListener('keydown', this._onKey);
    window.addEventListener('pointermove', this._onMove, { passive: false });
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onCancel);
    this.container.addEventListener('contextmenu', this._onContext);
  }

  handlePointerDown(event) {
    if (!this.options.interactive || this._promo) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const square = this.squareFromPoint(event.clientX, event.clientY);
    if (!square) return;
    this.container.focus({ preventScroll: true });
    this.setFocusSquare(square);
    const piece = this.position[square];

    if (this.selected && this.targets.some((t) => t.to === square)) {
      event.preventDefault();
      this.clearSelection();
      this.attemptMove(this.selectedSquare, square);
      this._suppressTap = true;
      return;
    }

    if (piece && piece.color === this._moverColor()) {
      const moves = this.options.movesFor(square) || [];
      if (!moves.length) { this.clearSelection(); return; }
      event.preventDefault();
      if (this.selected === square) { this.clearSelection(); return; }
      this.selectedSquare = square;
      this.select(square);
      this._drag = {
        from: square,
        piece,
        startX: event.clientX,
        startY: event.clientY,
        pointerId: event.pointerId,
        moved: false,
        ghost: null,
        sourceEl: event.target.closest('.piece')
      };
      return;
    }

    if (this.selected && !this.targets.some((t) => t.to === square)) {
      this.clearSelection();
    }
  }

  handlePointerMove(event) {
    if (!this._drag) return;
    const drag = this._drag;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      if (!this.board3d) {
        const ghost = document.createElement('div');
        ghost.className = 'drag-ghost';
        const img = document.createElement('img');
        img.src = PIECE_SRC(this.options.pieceSet, drag.piece.color, drag.piece.type);
        img.alt = '';
        ghost.append(img);
        document.body.append(ghost);
        drag.ghost = ghost;
        drag.sourceEl?.classList.add('dragging');
      }
    }
    event.preventDefault();
    if (drag.ghost) {
      drag.ghost.style.left = `${event.clientX}px`;
      drag.ghost.style.top = `${event.clientY}px`;
    }
  }

  async handlePointerUp(event) {
    if (!this._drag) return;
    const drag = this._drag;
    this._drag = null;
    drag.ghost?.remove();
    drag.sourceEl?.classList.remove('dragging');
    if (!drag.moved) {
      this._suppressTap = false;
      return;
    }
    const targetSquare = this.squareFromPoint(event.clientX, event.clientY);
    const target = targetSquare ? this.targets.some((t) => t.to === targetSquare) : false;
    if (target) {
      this.clearSelection();
      this.attemptMove(drag.from, targetSquare);
    } else {
      this.clearSelection();
    }
  }

  cancelDrag() {
    if (!this._drag) return;
    this._drag.ghost?.remove();
    this._drag.sourceEl?.classList.remove('dragging');
    this._drag = null;
  }

  handleContextMenu(event) {
    event.preventDefault();
    if (!this.options.interactive) return;
    const square = this.squareFromPoint(event.clientX, event.clientY);
    if (!square) return;
    this.clearSelection();
    this.options.onRightClick?.(square);
  }

  setFocusSquare(square) {
    if (!square) return;
    this.focusSquare = square;
    this.squareLayer.querySelectorAll('.keyboard-focus').forEach((node) => node.classList.remove('keyboard-focus'));
    this.squareLayer.querySelector(`[data-square="${square}"]`)?.classList.add('keyboard-focus');
    this.container.setAttribute('aria-label', `Chess board. ${square} focused. Use the arrow keys to move, Enter or Space to select and move, Escape to cancel.`);
    this._sync3d?.();
  }

  handleKeyDown(event) {
    if (!this.options.interactive) return;
    const key = event.key;
    if (key === 'Escape') {
      this.clearSelection();
      event.preventDefault();
      return;
    }
    const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (steps[key]) {
      event.preventDefault();
      if (!this.focusSquare) {
        this.focusSquare = this._moverColor() === 'b' ? 'e7' : 'e2';
      }
      const { vx, vy } = this.visualCoords(this.focusSquare);
      const nextX = Math.max(0, Math.min(7, vx + steps[key][0]));
      const nextY = Math.max(0, Math.min(7, vy + steps[key][1]));
      const white = this.options.orientation === 'white';
      const file = white ? FILES[nextX] : FILES[7 - nextX];
      const rank = white ? 8 - nextY : nextY + 1;
      this.setFocusSquare(`${file}${rank}`);
      return;
    }
    if (key !== 'Enter' && key !== ' ') return;
    event.preventDefault();
    const square = this.focusSquare;
    if (!square) return;
    if (this.selected && this.targets.some((target) => target.to === square)) {
      const from = this.selected;
      this.clearSelection();
      this.attemptMove(from, square);
      return;
    }
    const piece = this.position[square];
    const moves = piece && piece.color === this._moverColor() ? this.options.movesFor(square) || [] : [];
    if (moves.length) {
      if (this.selected === square) this.clearSelection();
      else this.select(square);
    } else if (this.selected) {
      this.clearSelection();
    }
  }

  async attemptMove(from, to, promotion) {
    if (!from || !to) return;
    const moves = (this.options.movesFor(from) || []).filter((m) => m.to === to);
    if (!moves.length) return;
    let chosen = promotion;
    if (!chosen && moves.some((m) => m.promotion)) {
      chosen = await this.askPromotion(this._moverColor());
      if (!chosen) return;
    }
    this.options.onMove?.({ from, to, promotion: chosen });
  }

  askPromotion(color) {
    if (this._promo) return Promise.resolve(null);
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'board-promo';
      const card = document.createElement('div');
      card.className = 'promo-card';
      const label = document.createElement('p');
      label.textContent = 'Promote pawn';
      const options = document.createElement('div');
      options.className = 'promo-options';
      const finish = (value) => {
        this._promo = null;
        overlay.remove();
        resolve(value);
      };
      for (const type of ['q', 'r', 'b', 'n']) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'promo-btn';
        btn.setAttribute('aria-label', `Promote to ${type === 'q' ? 'queen' : type === 'r' ? 'rook' : type === 'b' ? 'bishop' : 'knight'}`);
        const img = document.createElement('img');
        img.src = PIECE_SRC(this.options.pieceSet, color, type);
        img.alt = '';
        btn.append(img);
        btn.addEventListener('click', () => finish(type));
        options.append(btn);
      }
      card.append(label, options);
      overlay.append(card);
      overlay.addEventListener('click', (e) => { if (e.target === overlay) finish(null); });
      overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') finish(null); });
      this.container.append(overlay);
      this._promo = overlay;
      options.querySelector('button')?.focus();
    });
  }

  async enable3D() {
    if (this.board3d) return true;
    if (this._enable3dPromise) return this._enable3dPromise;
    const token = (this._render3dToken || 0) + 1;
    this._render3dToken = token;
    const promise = (async () => {
      try {
        const { Board3D, webglAvailable } = await import('./three/board3d.js');
        if (!webglAvailable()) throw new Error('WebGL is not available');
        if (this._destroyedBoard || token !== this._render3dToken || !this.options.renderer3d) return false;
        if (this.board3d) return true;
        this.board3d = new Board3D(this, {
          quality: this.options.quality3d,
          animation: this.options.animation,
          showCoords: this.options.showCoords,
          reducedMotion: !this.options.animation || this.options.reducedEffects || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,
          cosmetics: this.options.cosmetics,
          theme: this.options.theme3d
        });
        return true;
      } catch (error) {
        console.warn('3D board unavailable, using the 2D board:', error);
        this.container.querySelectorAll('.board3d-canvas').forEach((canvas) => canvas.remove());
        delete this.container.dataset.renderer;
        this.board3d = null;
        window.dispatchEvent(new CustomEvent('board3d:failed', { detail: { message: String(error?.message || error) } }));
        return false;
      }
    })();
    this._enable3dPromise = promise;
    try {
      return await promise;
    } finally {
      if (this._enable3dPromise === promise) this._enable3dPromise = null;
    }
  }

  async setRenderer3d(enabled) {
    this.options.renderer3d = Boolean(enabled);
    if (this.options.renderer3d) {
      const first = await this.enable3D();
      // A fast off/on toggle can leave an older import holding the in-flight
      // slot. Once it settles, start a fresh attempt if 3D is still wanted.
      if (!first && this.options.renderer3d && !this._destroyedBoard && !this.board3d) {
        return this.enable3D();
      }
      return first;
    }
    this._render3dToken = (this._render3dToken || 0) + 1;
    this.board3d?.destroy();
    this.board3d = null;
    this.container.querySelectorAll('.board3d-canvas').forEach((canvas) => canvas.remove());
    delete this.container.dataset.renderer;
    return false;
  }

  destroy() {
    this._destroyedBoard = true;
    this.board3d?.destroy();
    this.board3d = null;
    this.container.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('pointercancel', this._onCancel);
    this.container.removeEventListener('contextmenu', this._onContext);
    this.container.removeEventListener('keydown', this._onKey);
    this.cancelDrag();
    this.container.innerHTML = '';
    this.container.classList.remove('chessboard');
  }
}

export function createMiniBoard(container, fen, { orientation = 'white', theme = 'wood', pieceSet = 'cburnett', lastMove = null, arrows = [], size = null } = {}) {
  const board = new ChessBoard(container, {
    fen,
    orientation,
    theme,
    pieceSet,
    interactive: false,
    showCoords: false,
    animation: false
  });
  board.setPosition(fen, { lastMove, animate: false });
  if (arrows.length) board.setArrows(arrows);
  container.classList.add('mini');
  if (size) container.style.maxWidth = `${size}px`;
  return board;
}
