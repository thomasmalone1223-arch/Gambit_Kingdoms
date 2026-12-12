// Procedural GAMBIT piece geometry. No external models: fast, offline and tunable.
import * as THREE from '../../vendor/three.module.min.js';

const DEG = Math.PI / 180;

const PROFILE = {
  pawn: [
    [0, 0], [0.30, 0], [0.33, 0.025], [0.31, 0.06], [0.24, 0.085],
    [0.15, 0.11], [0.125, 0.16], [0.17, 0.2], [0.2, 0.225], [0.12, 0.25],
    [0.115, 0.29], [0.19, 0.33], [0.2, 0.355], [0.12, 0.39]
  ],
  rook: [
    [0, 0], [0.335, 0], [0.36, 0.03], [0.335, 0.07], [0.27, 0.095],
    [0.22, 0.12], [0.215, 0.17], [0.2, 0.42], [0.24, 0.45], [0.3, 0.48],
    [0.31, 0.52], [0.25, 0.55], [0.245, 0.6]
  ],
  bishop: [
    [0, 0], [0.32, 0], [0.345, 0.03], [0.32, 0.065], [0.25, 0.09],
    [0.17, 0.12], [0.15, 0.17], [0.155, 0.22], [0.135, 0.34], [0.15, 0.4],
    [0.2, 0.43], [0.215, 0.46], [0.13, 0.49]
  ],
  queen: [
    [0, 0], [0.35, 0], [0.375, 0.032], [0.34, 0.07], [0.27, 0.095],
    [0.19, 0.13], [0.16, 0.2], [0.15, 0.26], [0.135, 0.36], [0.145, 0.44],
    [0.19, 0.47], [0.21, 0.5], [0.16, 0.53], [0.17, 0.58], [0.235, 0.63]
  ],
  king: [
    [0, 0], [0.36, 0], [0.385, 0.032], [0.35, 0.07], [0.28, 0.1],
    [0.2, 0.135], [0.17, 0.2], [0.16, 0.28], [0.145, 0.4], [0.155, 0.47],
    [0.2, 0.5], [0.22, 0.53], [0.165, 0.56], [0.18, 0.62], [0.25, 0.68],
    [0.255, 0.7], [0.2, 0.72]
  ]
};

const HEIGHT = { p: 0.52, r: 0.6, b: 0.74, q: 0.82, k: 0.9, n: 0.72 };

function lathe(points, segments = 40) {
  const profile = points.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y));
  return new THREE.LatheGeometry(profile, segments);
}

function horseShape() {
  const s = new THREE.Shape();
  const pts = [
    [-0.2, 0], [-0.245, 0.16], [-0.235, 0.34], [-0.275, 0.42],
    [-0.19, 0.45], [-0.235, 0.55], [-0.145, 0.55], [-0.165, 0.64],
    [-0.08, 0.6], [-0.035, 0.7], [0.0, 0.61], [0.1, 0.57],
    [0.16, 0.49], [0.255, 0.41], [0.29, 0.34], [0.265, 0.28],
    [0.18, 0.26], [0.15, 0.21], [0.2, 0.08], [0.17, 0]
  ];
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  return s;
}

function goldMaterial(env, level) {
  return new THREE.MeshStandardMaterial({
    color: '#c9a15d',
    metalness: 1,
    roughness: level === 'low' ? 0.4 : 0.24,
    envMap: env,
    envMapIntensity: level === 'high' ? 1.35 : 0.9
  });
}

function bodyMaterial(color, finish, env, level) {
  const base = {
    color,
    metalness: finish === 'gilt' ? 0.9 : finish === 'bronze' ? 0.72 : finish === 'obsidian' ? 0.35 : finish === 'pearl' ? 0.28 : 0.15,
    roughness: finish === 'gilt' ? 0.22 : finish === 'bronze' ? 0.34 : finish === 'obsidian' ? 0.18 : finish === 'ivory' ? 0.42 : finish === 'pearl' ? 0.2 : 0.32,
    envMap: env,
    envMapIntensity: level === 'high' ? 1.1 : 0.65
  };
  if (level === 'high') {
    base.clearcoat = finish === 'obsidian' ? 1 : 0.45;
    base.clearcoatRoughness = finish === 'gilt' ? 0.16 : 0.25;
  }
  return new THREE.MeshPhysicalMaterial(base);
}

function gemMaterial(color, emissive = true) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: emissive ? color : '#000000',
    emissiveIntensity: emissive ? 0.55 : 0,
    metalness: 0.4,
    roughness: 0.15
  });
}

function addCrown(group, style, bodyMat, goldMat, level, gem) {
  const y = 0.72;
  const spikes = new THREE.Group();
  const count = style === 'crown-celestial' || style === 'crown-sovereign' ? 8 : style === 'crown-ember' ? 6 : 4;
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.052, style === 'crown-obsidian' ? 0.2 : 0.14, 4), goldMat);
    cone.position.set(Math.cos(a) * 0.205, y + 0.08, Math.sin(a) * 0.205);
    cone.rotation.y = -a;
    cone.castShadow = level !== 'low';
    spikes.add(cone);
    if (style === 'crown-ember' || style === 'crown-celestial' || style === 'crown-sovereign') {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 8), gem);
      ball.position.set(Math.cos(a) * 0.205, y + 0.155, Math.sin(a) * 0.205);
      spikes.add(ball);
    }
  }
  group.add(spikes);

  if (style === 'crown-warden') {
    for (let i = 0; i < 4; i += 1) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.14, 0.055), bodyMat);
      const angle = (i / 4) * Math.PI * 2;
      guard.position.set(Math.cos(angle) * 0.205, y + 0.015, Math.sin(angle) * 0.205);
      guard.rotation.y = -angle;
      group.add(guard);
    }
    const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), gem);
    seal.position.set(0, y + 0.085, 0.23);
    group.add(seal);
  }
  if (style === 'crown-celestial' || style === 'crown-sovereign') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(style === 'crown-sovereign' ? 0.32 : 0.29, 0.014, 8, 48), goldMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = y + 0.19;
    group.add(halo);
  }
  if (style === 'crown-sovereign') {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 5), bodyMat);
    spire.position.y = y + 0.34;
    spire.castShadow = level !== 'low';
    group.add(spire);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), gem);
    star.position.y = y + 0.51;
    group.add(star);
  } else if (style === 'crown-obsidian') {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 5), bodyMat);
    shard.position.y = y + 0.22;
    shard.castShadow = level !== 'low';
    group.add(shard);
  } else {
    // Cross finial: a king needs a cross.
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.17, 0.045), goldMat);
    crossV.position.y = y + 0.15;
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.042, 0.042), goldMat);
    crossH.position.y = y + 0.16;
    group.add(crossV, crossH);
  }
}

function addBaseTrim(group, radius, material, level) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.018, 8, 36), material);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.035;
  group.add(ring);
  if (level !== 'low') {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, 0.012, 6, 28), material);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.105;
    group.add(collar);
  }
}

/**
 * Build one chess piece group.
 * @param {'p'|'r'|'n'|'b'|'q'|'k'} type
 * @param {'w'|'b'} color
 * @param {object} options { finish, accent, crown, level, env, bodyColor }
 */
export function createPiece(type, color, options = {}) {
  const level = options.level || 'medium';
  const env = options.env || null;
  const accent = options.accent || '#c9a15d';
  const finish = options.finish || 'polished';
  const bodyColor = options.bodyColor || (color === 'w' ? '#e9dfc8' : '#1b1d22');
  const body = bodyMaterial(bodyColor, finish, env, level);
  const gold = goldMaterial(env, level).clone();
  gold.color = new THREE.Color(accent);
  const gem = gemMaterial(options.gem || '#e07a4a');
  const group = new THREE.Group();
  const segments = level === 'low' ? 20 : level === 'high' ? 56 : 36;

  if (type === 'n') {
    const base = new THREE.Mesh(lathe(PROFILE.pawn.slice(0, 10), segments), body);
    base.scale.set(1.08, 0.55, 1.08);
    group.add(base);
    addBaseTrim(group, 0.32, gold, level);
    const geom = new THREE.ExtrudeGeometry(horseShape(), {
      depth: 0.23,
      bevelEnabled: true,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      bevelSegments: level === 'low' ? 1 : 3,
      steps: 1
    });
    geom.center();
    const head = new THREE.Mesh(geom, body);
    head.scale.set(0.95, 0.98, 1);
    head.position.y = 0.43;
    head.castShadow = level !== 'low';
    group.add(head);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), gem);
    eye.position.set(0.11, 0.48, 0.125);
    group.add(eye);
  } else if (type === 'k') {
    const bodyMesh = new THREE.Mesh(lathe(PROFILE.king, segments), body);
    bodyMesh.castShadow = level !== 'low';
    group.add(bodyMesh);
    addBaseTrim(group, 0.34, gold, level);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.025, 8, 32), gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.69;
    group.add(band);
    addCrown(group, options.crown || 'crown-iron', body, gold, level, gem);
  } else if (type === 'q') {
    const bodyMesh = new THREE.Mesh(lathe(PROFILE.queen, segments), body);
    bodyMesh.castShadow = level !== 'low';
    group.add(bodyMesh);
    addBaseTrim(group, 0.33, gold, level);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 30), gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.56;
    group.add(band);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), body);
    orb.position.y = 0.72;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), gold);
    tip.position.y = 0.8;
    group.add(orb, tip);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 5), gold);
      point.position.set(Math.cos(a) * 0.21, 0.67, Math.sin(a) * 0.21);
      point.rotation.y = -a;
      group.add(point);
    }
  } else if (type === 'r') {
    const bodyMesh = new THREE.Mesh(lathe(PROFILE.rook, segments), body);
    bodyMesh.castShadow = level !== 'low';
    group.add(bodyMesh);
    addBaseTrim(group, 0.31, gold, level);
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, segments, 1, true), body);
    turret.position.y = 0.64;
    group.add(turret);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.035, segments), gold);
    top.position.y = 0.7;
    group.add(top);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.1), body);
      merlon.position.set(Math.cos(a) * 0.23, 0.75, Math.sin(a) * 0.23);
      merlon.rotation.y = -a;
      merlon.castShadow = level !== 'low';
      group.add(merlon);
    }
  } else if (type === 'b') {
    const bodyMesh = new THREE.Mesh(lathe(PROFILE.bishop, segments), body);
    bodyMesh.castShadow = level !== 'low';
    group.add(bodyMesh);
    addBaseTrim(group, 0.31, gold, level);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 18), body);
    bulb.scale.set(1, 1.35, 1);
    bulb.position.y = 0.62;
    group.add(bulb);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.017, 8, 28), gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.545;
    group.add(band);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), gold);
    finial.position.y = 0.815;
    group.add(finial);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.17, 0.022), gold);
    slit.position.set(0.018, 0.66, 0.13);
    slit.rotation.z = 24 * DEG;
    group.add(slit);
  } else {
    const bodyMesh = new THREE.Mesh(lathe(PROFILE.pawn, segments), body);
    bodyMesh.castShadow = level !== 'low';
    group.add(bodyMesh);
    addBaseTrim(group, 0.28, gold, level);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), body);
    head.position.y = 0.46;
    head.castShadow = level !== 'low';
    group.add(head);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 8, 26), gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.385;
    group.add(band);
  }

  group.userData = { type, color, height: HEIGHT[type] || 0.7 };
  return group;
}

/** A large, detailed king for the armoury studio. */
export function createDisplayKing(config = {}) {
  const group = createPiece('k', 'w', { ...config, level: config.level || 'high' });
  const scale = 3.4;
  group.scale.setScalar(scale);
  // Raise so the base sits on the pedestal.
  group.position.y = 0;
  return group;
}

/** Soft studio environment built from a canvas gradient. */
export function makeEnvironment(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#3a342c');
  grad.addColorStop(0.42, '#171a1f');
  grad.addColorStop(0.52, '#0b0d10');
  grad.addColorStop(1, '#050608');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // Two soft light strips give the metal something to reflect.
  const strip = (x, w, colour, alpha) => {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, colour);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x, 30, w, 110);
    ctx.globalAlpha = 1;
  };
  strip(90, 90, '#f4d9a6', 0.85);
  strip(340, 46, '#cfe4ff', 0.5);
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
}

export const PIECE_HEIGHTS = HEIGHT;
