// The King's Armoury: a small Three.js studio with a rotatable king and a parade of pieces.
import * as THREE from '../../vendor/three.module.min.js';
import { createPiece, makeEnvironment } from './pieces.js';

const ease = (t) => 1 - (1 - t) ** 3;

export class KingStudio {
  constructor(container, options = {}) {
    if (!container) throw new Error('KingStudio needs a container');
    this.container = container;
    this.options = {
      config: {},
      quality: 'high',
      reducedMotion: false,
      ...options
    };
    this.mode = 'king';
    this.spin = !this.options.reducedMotion;
    this._raf = 0;
    this._destroyed = false;
    this._dragging = false;
    this._lastX = 0;
    this._lastY = 0;
    this._rotY = -0.3;
    this._rotX = 0.08;
    this._targetRotY = this._rotY;
    this._clock = new THREE.Clock();
    this._visible = true;
    this._build();
    this.setConfig(this.options.config);
    this.bind();
    this._loop();
  }

  _build() {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;
    this.canvas = renderer.domElement;
    this.canvas.className = 'studio-canvas';
    this.container.append(this.canvas);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    this.camera.position.set(0, 3.6, 10.4);
    this.camera.lookAt(0, 2.25, 0);
    this.env = makeEnvironment(renderer);
    this.scene.environment = this.env;

    const hemi = new THREE.HemisphereLight('#f6e3bd', '#0b0b0d', 0.7);
    this.scene.add(hemi);
    const key = new THREE.DirectionalLight('#ffe5b4', 3.4);
    key.position.set(-4, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 24;
    key.shadow.camera.left = -5;
    key.shadow.camera.right = 5;
    key.shadow.camera.top = 6;
    key.shadow.camera.bottom = -3;
    key.shadow.bias = -0.001;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#8cb2dc', 2.4);
    rim.position.set(6, 5, -6);
    this.scene.add(rim);
    const front = new THREE.PointLight('#ffbd7a', 22, 18, 2);
    front.position.set(0, 2.5, 6);
    this.scene.add(front);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 64),
      new THREE.MeshStandardMaterial({ color: '#0a0908', roughness: 0.9, metalness: 0.2 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.pedestal = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: '#151412', roughness: 0.35, metalness: 0.35, envMap: this.env });
    const gold = new THREE.MeshStandardMaterial({ color: '#b8935c', roughness: 0.22, metalness: 1, envMap: this.env });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.66, 0.22, 64), stone);
    base.position.y = 0.11;
    base.receiveShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.44, 0.028, 8, 64), gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.23;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.25, 0.1, 64), new THREE.MeshStandardMaterial({
      color: '#0d0c0b', roughness: 0.2, metalness: 0.5, envMap: this.env
    }));
    disc.position.y = 0.26;
    disc.receiveShadow = true;
    this.pedestal.add(base, ring, disc);
    this.scene.add(this.pedestal);

    this.subject = new THREE.Group();
    this.scene.add(this.subject);

    this._buildParticles();
    this._onResize = () => this.resize();
    this._observer = new ResizeObserver(this._onResize);
    this._observer.observe(this.container);
    this._visibility = new IntersectionObserver(([entry]) => { this._visible = entry.isIntersecting; }, { threshold: 0.01 });
    this._visibility.observe(this.container);
    this.resize();
  }

  _buildParticles() {
    const count = this.options.reducedMotion ? 0 : 90;
    const positions = new Float32Array(count * 3);
    this._speeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const radius = 2.6 + Math.random() * 3;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.random() * 6;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
      this._speeds[i] = 0.15 + Math.random() * 0.35;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#e2b875',
      size: 0.055,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.particles = new THREE.Points(geo, mat);
    this.particles.position.y = 0.3;
    this.scene.add(this.particles);
  }

  setConfig(config = {}) {
    const key = JSON.stringify(config);
    if (key === this._configKey) return;
    this._configKey = key;
    this.config = config;
    for (const child of [...this.subject.children]) {
      this.subject.remove(child);
      disposeTree(child);
    }
    if (this.mode === 'king') {
      const king = createPiece('k', 'w', {
        level: 'high',
        env: this.env,
        crown: config.crown,
        finish: config.finish,
        accent: config.accentColor || '#d8b477',
        bodyColor: config.primaryColor || '#e9dfc8',
        gem: config.accentColor || '#d8b477'
      });
      king.scale.setScalar(3.1);
      king.position.y = 0.31;
      king.rotation.y = -0.4;
      this.subject.add(king);
      this.subject.position.y = 0;
    } else {
      const order = ['p', 'n', 'b', 'r', 'q', 'k'];
      order.forEach((type, index) => {
        const piece = createPiece(type, index === order.length - 1 ? 'b' : 'w', {
          level: 'high',
          env: this.env,
          crown: config.crown,
          finish: config.finish,
          accent: config.accentColor || '#d8b477',
          bodyColor: index === order.length - 1 ? (config.secondaryColor || '#1b1d22') : (config.primaryColor || '#e9dfc8'),
          gem: config.accentColor || '#d8b477'
        });
        piece.scale.setScalar(2.5);
        piece.position.set((index - 2.5) * 1.75, 0.3, 0);
        piece.rotation.y = index === order.length - 1 ? -0.5 : 0;
        this.subject.add(piece);
      });
    }
    this.resize();
  }

  setMode(mode) {
    this.mode = mode === 'parade' ? 'parade' : 'king';
    this._configKey = null;
    this.setConfig(this.config);
  }

  resetView() {
    this._targetRotY = -0.3;
    this._rotX = 0.08;
  }

  setSpin(value) {
    this.spin = Boolean(value);
    if (this.spin) this._targetRotY = this._rotY + Math.PI * 2;
  }

  resize() {
    if (!this.renderer) return;
    const rect = this.container.getBoundingClientRect();
    if (!rect.width) return;
    this.renderer.setSize(rect.width, Math.max(rect.height, 320), false);
    this.camera.aspect = rect.width / Math.max(rect.height, 320);
    const wide = rect.width / Math.max(rect.height, 320);
    if (this.mode === 'parade') {
      this.camera.position.set(0, 3.1 + (1 - wide) * 2, wide < 1 ? 15 : 11.6);
      this.camera.fov = 38;
      this.camera.lookAt(0, 1.5, 0);
    } else {
      this.camera.position.set(0, 3.8 + (1 - wide) * 1.4, wide < 1 ? 12.4 : 10.2);
      this.camera.fov = 30;
      this.camera.lookAt(0, 2.2, 0);
    }
    this.camera.updateProjectionMatrix();
  }

  bind() {
    this._onDown = (event) => {
      this._dragging = true;
      this._lastX = event.clientX;
      this._lastY = event.clientY;
      this._dragMoved = false;
      this.canvas.setPointerCapture?.(event.pointerId);
    };
    this._onMove = (event) => {
      if (!this._dragging) return;
      const dx = event.clientX - this._lastX;
      const dy = event.clientY - this._lastY;
      this._lastX = event.clientX;
      this._lastY = event.clientY;
      if (Math.abs(dx) + Math.abs(dy) > 1) this._dragMoved = true;
      this._targetRotY += dx * 0.012;
      this._rotX = Math.max(-0.35, Math.min(0.55, this._rotX + dy * 0.006));
    };
    this._onUp = (event) => {
      this._dragging = false;
      this.canvas.releasePointerCapture?.(event.pointerId);
    };
    this.canvas.addEventListener('pointerdown', this._onDown);
    this.canvas.addEventListener('pointermove', this._onMove);
    this.canvas.addEventListener('pointerup', this._onUp);
    this.canvas.addEventListener('pointercancel', this._onUp);
  }

  _loop() {
    if (this._destroyed) return;
    this._raf = requestAnimationFrame(() => this._loop());
    if (document.hidden || !this._visible) return;
    const dt = Math.min(0.05, this._clock.getDelta());
    if (this.spin && !this._dragging && !this.options.reducedMotion) this._targetRotY += dt * 0.32;
    this._rotY += (this._targetRotY - this._rotY) * 0.09;
    this.subject.rotation.y = this._rotY;
    this.subject.rotation.x = this._rotX;
    if (this.particles) {
      const pos = this.particles.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        let y = pos.getY(i) + this._speeds[i] * dt;
        if (y > 6) y = 0;
        pos.setY(i, y);
        pos.setX(i, pos.getX(i) + Math.sin(performance.now() / 2600 + i) * dt * 0.02);
      }
      pos.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this._destroyed) return;
    this._destroyed = true;
    cancelAnimationFrame(this._raf);
    this._observer?.disconnect();
    this._visibility?.disconnect();
    this.canvas.removeEventListener('pointerdown', this._onDown);
    this.canvas.removeEventListener('pointermove', this._onMove);
    this.canvas.removeEventListener('pointerup', this._onUp);
    this.canvas.removeEventListener('pointercancel', this._onUp);
    disposeTree(this.scene);
    this.env?.dispose?.();
    this.renderer?.dispose();
    this.canvas?.remove();
  }
}

function disposeTree(root) {
  if (!root) return;
  root.traverse?.((node) => {
    node.geometry?.dispose?.();
    const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const mat of mats) {
      for (const [key, value] of Object.entries(mat)) if (key !== 'envMap' && value?.isTexture) value.dispose?.();
      mat.dispose?.();
    }
  });
}

