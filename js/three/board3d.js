// Optional 3D chessboard renderer. The DOM board keeps all rules and input;
// this layer only draws the position, highlights and physical piece motion.
import * as THREE from '../../vendor/three.module.min.js';
import { createPiece, makeEnvironment } from './pieces.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const THEME = {
  wood: { light: '#d8c3a0', dark: '#7a5a3d', frame: '#2a2018', rim: '#c9a15d' },
  green: { light: '#d9dcc4', dark: '#59714c', frame: '#1d241c', rim: '#b8c29a' },
  blue: { light: '#cfd9df', dark: '#5b7283', frame: '#19242c', rim: '#a9c2cf' },
  slate: { light: '#c2ccd6', dark: '#46576b', frame: '#171d24', rim: '#a5b5c4' },
  emerald: { light: '#d5dccb', dark: '#3f5a4b', frame: '#17211b', rim: '#a9c2ac' },
  rose: { light: '#e8d3cf', dark: '#87575f', frame: '#281a1c', rim: '#d6b1ad' },
  obsidian: { light: '#c9b998', dark: '#242322', frame: '#0c0b0a', rim: '#cda868' },
  royal: { light: '#dcc9a3', dark: '#57422a', frame: '#1e150c', rim: '#e0bd7c' },
  ember: { light: '#d6ac82', dark: '#45251f', frame: '#21100d', rim: '#e78a55' },
  frost: { light: '#c6d7df', dark: '#33505f', frame: '#101c24', rim: '#b9dbe8' },
  celestial: { light: '#e4ddc7', dark: '#3b3f60', frame: '#161827', rim: '#e4cf96' },
  vault: { light: '#d3c8e2', dark: '#2c2340', frame: '#0d0914', rim: '#b49ad9' }
};

const ease = (t) => 1 - (1 - t) ** 3;

export class Board3D {
  constructor(board, options = {}) {
    if (!board?.container) throw new Error('Board3D needs a board');
    this.board = board;
    this.options = {
      quality: 'medium',
      animation: true,
      reducedMotion: false,
      showCoords: board.options.showCoords !== false,
      cosmetics: {},
      theme: board.options.theme || 'obsidian',
      ...options
    };
    this.container = board.container;
    this._raf = 0;
    this._tweens = [];
    this._lastFen = null;
    this._prevPosition = {};
    this._lastMoveKey = null;
    this._hoverSquare = null;
    this._clock = new THREE.Clock();
    this._lastRenderAt = 0;
    this._destroyed = false;
    this._visible = true;
    this._buildScene();
    board.container.dataset.renderer = '3d';
    // ChessBoard calls this hook after every position and highlight change.
    board._sync3d = () => this.sync();
    this._onResize = () => this.resize();
    this._observer = new ResizeObserver(this._onResize);
    this._observer.observe(this.container);
    this._visibility = new IntersectionObserver(([entry]) => { this._visible = entry.isIntersecting; }, { threshold: 0.01 });
    this._visibility.observe(this.container);
    this._onPointer = (event) => this.handlePointer(event);
    this.container.addEventListener('pointermove', this._onPointer, { passive: true });
    this.container.addEventListener('pointerleave', () => {
      this._hoverSquare = null;
      this._hover.visible = false;
    });
    this._onVisibility = () => { if (!document.hidden) this._clock.getDelta(); };
    document.addEventListener('visibilitychange', this._onVisibility);
    this.resize();
    this.sync();
    this._loop();
  }

  _buildScene() {
    const quality = this.options.quality;
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: quality !== 'low',
      powerPreference: quality === 'low' ? 'default' : 'high-performance'
    });
    this._pixelCap = quality === 'high' ? 1.75 : quality === 'medium' ? 1.35 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._pixelCap));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    if (quality !== 'low') {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    this.renderer = renderer;
    this.canvas = renderer.domElement;
    this.canvas.className = 'board3d-canvas';
    // Development handle for layout checks. It changes no chess behaviour.
    this.canvas.__board3d = this;
    this.canvas.setAttribute('aria-hidden', 'true');
    this.container.prepend(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    this.camera.position.set(0, 9.4, 9.9);
    this.camera.lookAt(0, 0, 0.2);
    this.baseCamera = this.camera.position.clone();

    this.env = quality === 'low' ? null : makeEnvironment(renderer);
    this.scene.environment = this.env;

    const hemi = new THREE.HemisphereLight('#f6e6c8', '#12100d', quality === 'low' ? 1.0 : 0.65);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#ffe7bd', quality === 'low' ? 2.2 : 3.1);
    key.position.set(-5.5, 11, 6);
    if (quality !== 'low') {
      key.castShadow = true;
      key.shadow.mapSize.set(quality === 'high' ? 2048 : 1024, quality === 'high' ? 2048 : 1024);
      key.shadow.camera.left = -7;
      key.shadow.camera.right = 7;
      key.shadow.camera.top = 7;
      key.shadow.camera.bottom = -7;
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 26;
      key.shadow.bias = -0.0006;
      key.shadow.radius = 3;
    }
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#8fb4d8', 1.1);
    rim.position.set(6, 7, -7);
    this.scene.add(rim);
    const warm = new THREE.PointLight('#ff9d5c', quality === 'high' ? 28 : 12, 22, 2);
    warm.position.set(7, 5, -5);
    this.scene.add(warm);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this._buildBoard();
    this._buildLabels();
    this.piecesGroup = new THREE.Group();
    this.piecesGroup.position.y = 0.03;
    this.root.add(this.piecesGroup);
    this._buildHighlights();
  }

  _buildBoard() {
    const palette = THEME[this.options.theme] || THEME.obsidian;
    this.boardPalette = palette;
    this.frameMat = new THREE.MeshPhysicalMaterial({
      color: palette.frame,
      metalness: 0.55,
      roughness: 0.3,
      clearcoat: this.options.quality === 'high' ? 0.8 : 0,
      clearcoatRoughness: 0.2,
      envMap: this.env
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.42, 9.4), this.frameMat);
    frame.position.y = -0.22;
    frame.receiveShadow = this.options.quality !== 'low';
    this.root.add(frame);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(9.55, 0.1, 9.55), new THREE.MeshStandardMaterial({
      color: palette.rim,
      metalness: 1,
      roughness: 0.24,
      envMap: this.env
    }));
    rim.position.y = -0.04;
    this.root.add(rim);

    const lightMat = new THREE.MeshStandardMaterial({
      color: palette.light,
      roughness: 0.42,
      metalness: 0.08,
      envMap: this.env,
      envMapIntensity: 0.6
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: palette.dark,
      roughness: 0.46,
      metalness: 0.12,
      envMap: this.env,
      envMapIntensity: 0.6
    });
    const tileGeo = new THREE.BoxGeometry(0.965, 0.1, 0.965);
    this.tileMeshes = [];
    const borderGeo = new THREE.BoxGeometry(9.05, 0.04, 9.05);
    const inset = new THREE.Mesh(borderGeo, new THREE.MeshStandardMaterial({
      color: palette.frame,
      roughness: 0.5,
      metalness: 0.4,
      envMap: this.env
    }));
    inset.position.y = -0.03;
    this.root.add(inset);
    for (let file = 0; file < 8; file += 1) {
      for (let rank = 0; rank < 8; rank += 1) {
        const isLight = (file + rank) % 2 === 1;
        const tile = new THREE.Mesh(tileGeo, isLight ? lightMat : darkMat);
        tile.position.set(file - 3.5, -0.01, (7 - rank) - 3.5);
        tile.userData.square = `${FILES[file]}${rank + 1}`;
        tile.receiveShadow = this.options.quality !== 'low';
        this.tileMeshes.push(tile);
        this.root.add(tile);
      }
    }
  }

  _buildLabels() {
    this.coordGroup = new THREE.Group();
    this.root.add(this.coordGroup);
    const make = (text, colour = '#d9b57a') => {
      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 96;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, 96, 96);
      ctx.font = '600 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = colour;
      ctx.fillText(text, 48, 51);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
      sprite.scale.set(0.32, 0.32, 1);
      return sprite;
    };
    this.fileLabels = Array.from('abcdefgh', (letter) => make(letter));
    this.rankLabels = Array.from({ length: 8 }, (_, i) => make(String(i + 1), '#b9a98c'));
    this.fileLabels.forEach((sprite) => this.coordGroup.add(sprite));
    this.rankLabels.forEach((sprite) => this.coordGroup.add(sprite));
    this.coordGroup.visible = Boolean(this.options.showCoords);
    this._placeLabels(this._flipped());
  }

  _placeLabels(flipped) {
    if (!this.coordGroup) return;
    this.coordGroup.position.y = 0.16;
    this.fileLabels.forEach((sprite, i) => {
      sprite.position.set(flipped ? 3.5 - i : i - 3.5, 0, flipped ? -4.62 : 4.62);
    });
    this.rankLabels.forEach((sprite, i) => {
      sprite.position.set(flipped ? 4.62 : -4.62, 0, flipped ? i - 3.5 : 3.5 - i);
    });
  }

  _buildHighlights() {
    this.highlightGroup = new THREE.Group();
    this.highlightGroup.position.y = 0.055;
    this.root.add(this.highlightGroup);
    const flat = (geo, color, opacity) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
      return new THREE.Mesh(geo, mat);
    };
    this.lastFrom = flat(new THREE.PlaneGeometry(0.94, 0.94), '#d8b26a', 0.2);
    this.lastTo = flat(new THREE.PlaneGeometry(0.94, 0.94), '#d8b26a', 0.32);
    for (const mesh of [this.lastFrom, this.lastTo]) {
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.highlightGroup.add(mesh);
    }
    this.selectedRing = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.44, 32),
      new THREE.MeshBasicMaterial({ color: '#e6c78a', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })
    );
    this.selectedRing.rotation.x = -Math.PI / 2;
    this.selectedRing.visible = false;
    this.highlightGroup.add(this.selectedRing);
    this.targetGroup = new THREE.Group();
    this.highlightGroup.add(this.targetGroup);
    this.checkPlane = flat(new THREE.CircleGeometry(0.44, 32), '#ff4c3f', 0.45);
    this.checkPlane.rotation.x = -Math.PI / 2;
    this.checkPlane.visible = false;
    this.highlightGroup.add(this.checkPlane);
    this.hover = flat(new THREE.PlaneGeometry(0.98, 0.98), '#f4e6c8', 0.06);
    this.hover.rotation.x = -Math.PI / 2;
    this.hover.visible = false;
    this.highlightGroup.add(this.hover);
    this.focusPlane = flat(new THREE.PlaneGeometry(0.9, 0.9), '#f4e6c8', 0.2);
    this.focusPlane.rotation.x = -Math.PI / 2;
    this.focusPlane.visible = false;
    this.highlightGroup.add(this.focusPlane);
    this._targetSignature = '';

    this.captureFlash = new THREE.Group();
    this.root.add(this.captureFlash);

    this.arrowGroup = new THREE.Group();
    this.arrowGroup.position.y = 0.075;
    this.root.add(this.arrowGroup);
    this._arrowSignature = '';
  }

  squareAtPoint(clientX, clientY) {
    if (!this.tileMeshes?.length) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((clientY - rect.top) / rect.height) * 2 + 1;
    if (x < -1 || x > 1 || y < -1 || y > 1) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera({ x, y }, this.camera);
    const [hit] = ray.intersectObjects(this.tileMeshes, false);
    return hit?.object?.userData?.square || null;
  }

  squareToWorld(square, flip = false) {
    const file = FILES.indexOf(square[0]);
    const rank = Number(square[1]);
    let x = file - 3.5;
    let z = (8 - rank) - 3.5;
    if (flip) { x = -x; z = -z; }
    return { x, z };
  }

  _flipped() {
    return this.board.options.orientation === 'black';
  }

  sync() {
    if (this._destroyed) return;
    const position = this.board.position || {};
    const fen = this.board.fen;
    const flipped = this._flipped();
    const orientationChanged = this._flippedState !== flipped;
    this._flippedState = flipped;
    this._placeLabels(flipped);
    if (this.coordGroup) this.coordGroup.visible = Boolean(this.options.showCoords);
    const cosmetics = this.options.cosmetics || {};
    const cosmeticsKey = JSON.stringify(cosmetics);
    const theme = this.options.theme;
    const changed = fen !== this._lastFen || orientationChanged || cosmeticsKey !== this._cosmeticsKey || theme !== this._theme;
    if (!changed) {
      this._updateHighlights(position, flipped);
      return;
    }

    const previous = this._prevPosition || {};
    const lastMove = this.board.lastMove;
    const captureSquare = lastMove && previous[lastMove.to] ? lastMove.to : null;
    this._lastFen = fen;
    this._cosmeticsKey = cosmeticsKey;
    this._theme = theme;
    this._prevPosition = Object.fromEntries(Object.entries(position).map(([k, v]) => [k, { ...v }]));

    for (const child of [...this.piecesGroup.children]) {
      this.piecesGroup.remove(child);
      disposeTree(child);
    }
    this.captureFlash.clear();
    this._tweens = [];

    const level = this.options.quality;
    const bodyWhite = cosmetics.primaryColor || '#e9dfc8';
    const bodyBlack = cosmetics.secondaryColor || '#1b1d22';
    const accent = cosmetics.accentColor || '#c9a15d';
    const finish = cosmetics.finish || 'polished';

    for (const [square, piece] of Object.entries(position)) {
      if (!piece) continue;
      const mesh = createPiece(piece.type, piece.color, {
        level,
        env: this.env,
        accent,
        finish,
        crown: cosmetics.crown || 'crown-iron',
        bodyColor: piece.color === 'w' ? bodyWhite : bodyBlack,
        gem: piece.color === 'w' ? '#e08a4c' : '#d9a441'
      });
      const { x, z } = this.squareToWorld(square, flipped);
      mesh.position.set(x, 0, z);
      mesh.rotation.y = piece.color === 'b' ? Math.PI : 0;
      this.piecesGroup.add(mesh);
      mesh.userData.square = square;
      if (this.options.animation && lastMove && lastMove.to === square && !this.options.reducedMotion) {
        const start = this.squareToWorld(lastMove.from, flipped);
        const target = new THREE.Vector3(x, 0, z);
        mesh.position.set(start.x, 0, start.z);
        this._tweens.push({ object: mesh, from: mesh.position.clone(), to: target, start: performance.now(), duration: 300, arc: 0.42 });
      }
      if (this.options.animation && captureSquare && lastMove.to === square) {
        const ghost = createPiece(previous[captureSquare].type, previous[captureSquare].color, {
          level: 'low', env: this.env, accent, finish, bodyColor: previous[captureSquare].color === 'w' ? bodyWhite : bodyBlack
        });
        ghost.position.set(x, 0.02, z);
        ghost.rotation.y = piece.color === 'b' ? Math.PI : 0;
        this.captureFlash.add(ghost);
        this._tweens.push({ object: ghost, from: ghost.position.clone(), to: new THREE.Vector3(x, -0.3, z), start: performance.now(), duration: 320, arc: 0, shrink: true });
      }
      if (lastMove && lastMove.to === square && captureSquare) this._flashAt(x, z, accent);
    }

    // The rook moves in a castle. Animate it too; otherwise it teleports.
    if (lastMove && this.options.animation && !this.options.reducedMotion) {
      const fromFile = FILES.indexOf(lastMove.from[0]);
      const toFile = FILES.indexOf(lastMove.to[0]);
      if (fromFile >= 0 && toFile >= 0 && lastMove.from[1] === lastMove.to[1] && Math.abs(toFile - fromFile) === 2) {
        const rank = lastMove.to[1];
        const rookFrom = `${toFile > fromFile ? 'h' : 'a'}${rank}`;
        const rookTo = `${toFile > fromFile ? 'f' : 'd'}${rank}`;
        const rook = this.piecesGroup.children.find((piece) => piece.userData.square === rookTo);
        if (rook) {
          const start = this.squareToWorld(rookFrom, flipped);
          const end = this.squareToWorld(rookTo, flipped);
          rook.position.set(start.x, 0, start.z);
          this._tweens.push({ object: rook, from: rook.position.clone(), to: new THREE.Vector3(end.x, 0, end.z), start: performance.now() + 60, duration: 300, arc: 0.32 });
        }
      }
    }

    this._updateHighlights(position, flipped);
  }

  _flashAt(x, z, color) {
    if (this.options.quality === 'low' || this.options.reducedMotion) return;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.34, 32),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.09, z);
    this.captureFlash.add(ring);
    this._tweens.push({ object: ring, from: ring.position.clone(), to: ring.position.clone(), start: performance.now(), duration: 420, arc: 0, ring: true });
  }

  _updateHighlights(position, flipped) {
    const last = this.board.lastMove;
    const setAt = (mesh, square) => {
      if (!square) { mesh.visible = false; return; }
      const { x, z } = this.squareToWorld(square, flipped);
      mesh.position.set(x, 0.001, z);
      mesh.visible = true;
    };
    setAt(this.lastFrom, last?.from);
    setAt(this.lastTo, last?.to);
    setAt(this.selectedRing, this.board.selected);
    setAt(this.focusPlane, this.board.focusSquare);
    if (this.focusPlane.visible) this.focusPlane.position.y = 0.004;
    if (this.board.selected) {
      this.selectedRing.position.y = 0.002;
    }

    const targets = this.board.targets || [];
    const signature = `${this.board.selected || ''}|${targets.map((t) => `${t.to}${t.capture ? 'x' : ''}`).join(',')}|${flipped}`;
    if (signature !== this._targetSignature) {
      this._targetSignature = signature;
      for (const child of [...this.targetGroup.children]) {
        this.targetGroup.remove(child);
        disposeTree(child);
      }
      for (const target of targets) {
        const { x, z } = this.squareToWorld(target.to, flipped);
        const geo = target.capture ? new THREE.RingGeometry(0.38, 0.44, 28) : new THREE.CircleGeometry(0.11, 20);
        const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
          color: target.capture ? '#f0b27a' : '#e7d3a6',
          transparent: true,
          opacity: target.capture ? 0.85 : 0.72,
          side: THREE.DoubleSide,
          depthWrite: false
        }));
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, 0.002, z);
        this.targetGroup.add(mesh);
      }
    }

    if (this.board.checkSquare) {
      const { x, z } = this.squareToWorld(this.board.checkSquare, flipped);
      this.checkPlane.position.set(x, 0.003, z);
      this.checkPlane.visible = true;
    } else {
      this.checkPlane.visible = false;
    }

    const arrows = this.board.arrows || [];
    const arrowSignature = `${flipped}|${arrows.map((arrow) => `${arrow.from}${arrow.to}${arrow.color || 'gold'}`).join(',')}`;
    if (arrowSignature !== this._arrowSignature) {
      this._arrowSignature = arrowSignature;
      for (const child of [...this.arrowGroup.children]) {
        this.arrowGroup.remove(child);
        disposeTree(child);
      }
      const up = new THREE.Vector3(0, 1, 0);
      for (const arrow of arrows) {
        const from = this.squareToWorld(arrow.from, flipped);
        const to = this.squareToWorld(arrow.to, flipped);
        const dx = to.x - from.x;
        const dz = to.z - from.z;
        const length = Math.hypot(dx, dz);
        if (length < 0.2) continue;
        const dir = new THREE.Vector3(dx, 0, dz).normalize();
        const material = new THREE.MeshBasicMaterial({ color: arrow.color === 'red' ? '#e07a6c' : '#e6c88d', transparent: true, opacity: 0.82, depthWrite: false });
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 8), material);
        shaft.quaternion.setFromUnitVectors(up, dir);
        shaft.scale.y = Math.max(0.1, length - 0.34);
        shaft.position.set(from.x + dx / 2, 0, from.z + dz / 2);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 12), material);
        head.quaternion.setFromUnitVectors(up, dir);
        head.position.set(to.x - dir.x * 0.17, 0, to.z - dir.z * 0.17);
        this.arrowGroup.add(shaft, head);
      }
    }
  }

  handlePointer(event) {
    const square = this.board.squareFromPoint?.(event.clientX, event.clientY);
    if (square === this._hoverSquare) return;
    this._hoverSquare = square;
    if (!square) { this.hover.visible = false; return; }
    const { x, z } = this.squareToWorld(square, this._flipped());
    this.hover.position.set(x, 0, z);
    this.hover.visible = true;
  }

  setTheme(theme) {
    this.options.theme = theme;
    this.options.cosmetics = this.options.cosmetics || {};
    this.board.options.theme = theme;
    this.container.dataset.boardTheme = theme;
  }

  resize() {
    if (!this.renderer || this._destroyed) return;
    const rect = this.container.getBoundingClientRect();
    if (!rect.width) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._pixelCap || 1.5));
    this.renderer.setSize(rect.width, rect.height, false);
    this.camera.aspect = rect.width / Math.max(1, rect.height);
    this.camera.fov = 34;
    this.camera.updateProjectionMatrix();
    this._fitCamera();
  }

  _fitCamera() {
    const target = new THREE.Vector3(0, 0.28, 0.2);
    const direction = new THREE.Vector3(0, 1.0, 0.76).normalize();
    const corners = [];
    // The frame corners plus the playing corners. Tall pieces only stand on the
    // playing corners, so measuring the whole frame at king height is too strict.
    for (const x of [-4.85, 4.85]) for (const z of [-4.85, 4.85]) corners.push(new THREE.Vector3(x, 0.05, z));
    for (const x of [-3.5, 3.5]) for (const z of [-3.5, 3.5]) corners.push(new THREE.Vector3(x, 0.78, z));
    for (const x of [-3.5, 3.5]) corners.push(new THREE.Vector3(x, 1.02, -3.5));
    const place = (distance) => {
      this.camera.position.copy(target).addScaledVector(direction, distance);
      this.camera.lookAt(target);
      this.camera.updateMatrixWorld(true);
    };
    // Find the closest camera distance that keeps the whole frame and its
    // tallest pieces inside the canvas at every aspect ratio.
    let low = 8;
    let high = 52;
    let best = high;
    for (let i = 0; i < 26; i += 1) {
      const mid = (low + high) / 2;
      place(mid);
      let max = 0;
      for (const corner of corners) {
        const point = corner.clone().project(this.camera);
        max = Math.max(max, Math.abs(point.x), Math.abs(point.y));
      }
      if (max <= 0.92) { best = mid; high = mid; } else { low = mid; }
    }
    place(best);
    this.baseCamera.copy(this.camera.position);
    this._lookTarget = target.clone();
    this.renderer.render(this.scene, this.camera);
  }

  _loop() {
    if (this._destroyed) return;
    this._raf = requestAnimationFrame(() => this._loop());
    if (document.hidden || !this._visible) return;
    const now = performance.now();
    // Low and medium quality cap the render rate. The board stays responsive
    // while a small device spends less battery and GPU time on decoration.
    const frameGap = this.options.quality === 'low' ? 1000 / 30 : this.options.quality === 'medium' ? 1000 / 45 : 0;
    if (frameGap && now - this._lastRenderAt < frameGap) return;
    this._lastRenderAt = now;
    const dt = Math.min(0.05, this._clock.getDelta());
    for (let i = this._tweens.length - 1; i >= 0; i -= 1) {
      const tween = this._tweens[i];
      const t = Math.min(1, (now - tween.start) / tween.duration);
      const e = ease(t);
      if (tween.ring) {
        tween.object.scale.setScalar(1 + e * 2.2);
        tween.object.material.opacity = 0.9 * (1 - e);
      } else if (tween.shrink) {
        tween.object.position.lerpVectors(tween.from, tween.to, e);
        tween.object.scale.setScalar(1 - e * 0.7);
        tween.object.rotation.y += dt * 3;
      } else {
        tween.object.position.lerpVectors(tween.from, tween.to, e);
        tween.object.position.y = Math.sin(Math.PI * e) * tween.arc;
      }
      if (t >= 1) {
        if (tween.ring || tween.shrink) {
          tween.object.parent?.remove(tween.object);
          disposeTree(tween.object);
        }
        this._tweens.splice(i, 1);
      }
    }
    if (this.checkPlane.visible) {
      const t = now / 600;
      this.checkPlane.material.opacity = 0.32 + Math.sin(t) * 0.16;
      this.checkPlane.scale.setScalar(1 + Math.sin(t) * 0.04);
    }
    if (this.selectedRing.visible) {
      this.selectedRing.material.opacity = 0.7 + Math.sin(now / 420) * 0.2;
    }
    // Very small living camera drift. Disabled for reduced motion.
    if (!this.options.reducedMotion) {
      this.camera.position.x = this.baseCamera.x + Math.sin(now / 6400) * 0.025;
      this.camera.position.y = this.baseCamera.y + Math.sin(now / 8100) * 0.012;
      this.camera.lookAt(this._lookTarget || 0, 0.3, 0.2);
    }
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    cancelAnimationFrame(this._raf);
    try { this._observer?.disconnect(); } catch { /* ignore */ }
    try { this._visibility?.disconnect(); } catch { /* ignore */ }
    this.container.removeEventListener('pointermove', this._onPointer);
    document.removeEventListener('visibilitychange', this._onVisibility);
    delete this.board._sync3d;
    if (this.board?.container?.dataset.renderer === '3d') delete this.board.container.dataset.renderer;
    disposeTree(this.scene);
    this.env?.dispose?.();
    this.renderer?.dispose();
    this.canvas?.remove();
  }
}

function disposeTree(root) {
  if (!root) return;
  root.traverse?.((node) => {
    if (node.geometry) node.geometry.dispose?.();
    const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const mat of mats) {
      for (const [key, value] of Object.entries(mat)) {
        // The environment map is shared by every material and outlives a piece.
        if (key !== 'envMap' && value?.isTexture) value.dispose?.();
      }
      mat.dispose?.();
    }
  });
}

export function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch { return false; }
}
