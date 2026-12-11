import * as THREE from 'three';
import { toonMat, addOutline } from './toon.js';
import { clamp01, remap, easeOutBack, easeOutCubic } from './character.js';

// ---------------------------------------------------------------------------
// 1. Clustered-Sphere Breath / Smoke Puff
// ---------------------------------------------------------------------------
export function createBreathPuff() {
  const group = new THREE.Group();
  const mat = toonMat(0xf5f9ff);
  const specs = [
    { r: 0.055, dir: [0.0, 0.02, 0.22] },
    { r: 0.046, dir: [0.07, 0.05, 0.26] },
    { r: 0.044, dir: [-0.07, 0.04, 0.25] },
    { r: 0.038, dir: [0.04, -0.04, 0.30] },
    { r: 0.036, dir: [-0.05, -0.03, 0.28] },
    { r: 0.032, dir: [0.0, 0.08, 0.33] },
  ];
  const puffs = specs.map((s) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(s.r, 10, 10), mat);
    m.userData.dir = s.dir;
    group.add(m);
    return m;
  });
  addOutline(group, 0.008);
  group.visible = false;

  return {
    group,
    update(progress) {
      if (progress <= 0 || progress >= 1) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const e = easeOutCubic(progress);
      const pop = progress < 0.25 ? easeOutBack(progress / 0.25) : 1 - remap(progress, 0.55, 1.0);
      puffs.forEach((m, idx) => {
        const [dx, dy, dz] = m.userData.dir;
        m.position.set(dx * e * 1.35, dy * e * 1.35 + e * 0.08, dz * e * 1.45);
        const s = Math.max(0.001, pop * (1 + idx * 0.06));
        m.scale.setScalar(s);
      });
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Comic 5-Point Extruded Impact Stars
// ---------------------------------------------------------------------------
let sharedStarGeo = null;
function getStarGeometry() {
  if (sharedStarGeo) return sharedStarGeo;
  const shape = new THREE.Shape();
  const pts = 5;
  const outer = 0.085;
  const inner = 0.038;
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  sharedStarGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  sharedStarGeo.center();
  return sharedStarGeo;
}

export function createImpactStars(count = 5) {
  const group = new THREE.Group();
  const geo = getStarGeometry();
  const yellowMat = toonMat(0xffd43b, { emissive: 0x553800, emissiveIntensity: 0.35 });
  const orangeMat = toonMat(0xff8c42, { emissive: 0x441800, emissiveIntensity: 0.3 });

  const stars = [];
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, i % 2 === 0 ? yellowMat : orangeMat);
    group.add(mesh);
    stars.push(mesh);
  }
  addOutline(group, 0.009);
  group.visible = false;

  return {
    group,
    updateOrbit(progress, t, radius = 0.27) {
      if (progress <= 0 || progress >= 1) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const scaleEnv =
        progress < 0.18 ? easeOutBack(progress / 0.18) : 1 - remap(progress, 0.78, 1.0);
      for (let i = 0; i < stars.length; i++) {
        const ang = (i / stars.length) * Math.PI * 2 + t * 5.2;
        stars[i].position.set(
          Math.cos(ang) * radius,
          Math.sin(ang * 2) * 0.045,
          Math.sin(ang) * radius
        );
        stars[i].rotation.set(0.25, -ang + Math.PI / 2, t * 4.0 + i);
        stars[i].scale.setScalar(Math.max(0.01, scaleEnv));
      }
    },
    updateBurst(progress, spread = 0.42) {
      if (progress <= 0 || progress >= 1) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const e = easeOutCubic(progress);
      const s = progress < 0.2 ? easeOutBack(progress / 0.2) : 1 - remap(progress, 0.55, 1.0);
      for (let i = 0; i < stars.length; i++) {
        const ang = (i / stars.length) * Math.PI * 2 + 0.4;
        stars[i].position.set(
          Math.cos(ang) * spread * e,
          0.12 + Math.sin(progress * Math.PI) * 0.24 + (i % 2) * 0.06,
          Math.sin(ang) * spread * 0.65 * e
        );
        stars[i].rotation.set(0, 0, e * 3.5 + i);
        stars[i].scale.setScalar(Math.max(0.01, s * 0.9));
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Flying Comic Sweat Droplets
// ---------------------------------------------------------------------------
export function createSweatDrops(count = 6) {
  const group = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.0, -0.045),
    new THREE.Vector2(0.026, -0.025),
    new THREE.Vector2(0.022, 0.005),
    new THREE.Vector2(0.008, 0.035),
    new THREE.Vector2(0.0, 0.052),
  ];
  const dropGeo = new THREE.LatheGeometry(pts, 10);
  const dropMat = toonMat(0x7be0ff, { emissive: 0x1a5f8a, emissiveIntensity: 0.35 });

  const drops = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(dropGeo, dropMat);
    group.add(m);
    drops.push(m);
  }
  addOutline(group, 0.007);
  group.visible = false;

  return {
    group,
    update(t, active = false) {
      group.visible = active;
      if (!active) return;
      for (let i = 0; i < drops.length; i++) {
        const cycle = (t * 2.3 + i * (1 / drops.length)) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        const vx = side * (0.18 + (i % 3) * 0.09);
        const vy = 0.28 + (i % 2) * 0.09;
        const vz = ((i % 3) - 1) * 0.12;
        const x = side * 0.14 + vx * cycle;
        const y = 0.08 + vy * cycle - 0.55 * cycle * cycle;
        const z = vz * cycle;
        drops[i].position.set(x, y, z);
        drops[i].rotation.z = side * (-0.4 - cycle * 1.1);
        const sc = cycle < 0.15 ? cycle / 0.15 : 1 - remap(cycle, 0.7, 1.0);
        drops[i].scale.setScalar(Math.max(0.01, sc * 0.95));
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Warm Golden Merge Glow (rings + aura sphere + sparkles)
// ---------------------------------------------------------------------------
export function createMergeGlow() {
  const group = new THREE.Group();

  const auraMat = new THREE.MeshBasicMaterial({
    color: 0xffdf6b,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const aura = new THREE.Mesh(new THREE.SphereGeometry(0.68, 20, 18), auraMat);
  aura.userData.noOutline = true;
  aura.position.y = 0.92;
  group.add(aura);

  const ringMat = toonMat(0xffd24c, { emissive: 0xffaa00, emissiveIntensity: 0.55 });
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.48 + i * 0.12, 0.025, 8, 28), ringMat);
    r.rotation.x = Math.PI / 2;
    group.add(r);
    rings.push(r);
  }

  const stars = createImpactStars(6);
  group.add(stars.group);
  group.visible = false;

  return {
    group,
    update(progress, t) {
      if (progress <= 0 || progress >= 1) {
        group.visible = false;
        stars.group.visible = false;
        return;
      }
      group.visible = true;
      const bell = Math.sin(progress * Math.PI);
      auraMat.opacity = bell * 0.46;
      aura.scale.setScalar(0.65 + easeOutCubic(progress) * 0.95);

      rings.forEach((r, idx) => {
        const p = clamp01((progress - idx * 0.12) / 0.76);
        r.visible = p > 0 && p < 1;
        r.position.y = 0.15 + p * 1.55;
        const rs = Math.sin(p * Math.PI) * 1.15;
        r.scale.setScalar(Math.max(0.01, rs));
      });

      stars.group.position.set(0, 1.05, 0);
      stars.updateOrbit(progress, t, 0.58 + progress * 0.25);
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Spring-Animated 3D Pop-Up Labels (BACKWARDS?, STUCK, THE PARADOX, SELF-KINDNESS)
// ---------------------------------------------------------------------------
export function createPopupLabel3D(text, {
  bg = '#ffd43b',
  accent = '#fff3bf',
  fg = '#141821',
  width = 1.62,
  height = 0.46,
} = {}) {
  const group = new THREE.Group();

  // High-res label face CanvasTexture
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 288;
  const ctx = c.getContext('2d');

  // Bold comic badge face
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);

  // Diagonal comic highlight sheen stripe
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(90, 0);
  ctx.lineTo(250, 0);
  ctx.lineTo(130, c.height);
  ctx.lineTo(-30, c.height);
  ctx.closePath();
  ctx.fill();

  // Crisp inner comic border
  ctx.strokeStyle = '#141821';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, c.width - 36, c.height - 36);

  // Bold condensed label typography guaranteed to fit with generous margin
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = text.length > 11 ? 112 : 128;
  ctx.font = `900 ${fontSize}px "Arial Black", "Liberation Sans", Impact, sans-serif`;
  ctx.fillText(text, c.width / 2, c.height / 2 + 6, c.width - 110);

  const faceTex = new THREE.CanvasTexture(c);
  faceTex.colorSpace = THREE.SRGBColorSpace;

  const sideMat = toonMat(bg);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex });

  // BoxGeometry materials: [+x, -x, +y, -y, +z (front), -z (back)]
  const plaqueGeo = new THREE.BoxGeometry(width, height, 0.11);
  const plaque = new THREE.Mesh(plaqueGeo, [
    sideMat,
    sideMat,
    sideMat,
    sideMat,
    faceMat,
    sideMat,
  ]);
  plaque.castShadow = true;
  group.add(plaque);

  // Backing drop-plate for extra 3D depth
  const backPlate = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.07, height + 0.07, 0.06),
    toonMat(0x181d27)
  );
  backPlate.userData.noOutline = true;
  backPlate.position.set(0.035, -0.035, -0.055);
  group.add(backPlate);

  addOutline(plaque, 0.016);
  group.visible = false;

  return {
    group,
    update(t, startT, endT, cameraPos = null) {
      if (t < startT || t > endT) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const enterP = clamp01((t - startT) / 0.38);
      const exitP = clamp01((endT - t) / 0.26);
      const s = enterP < 1 ? easeOutBack(enterP, 2.1) : exitP;
      group.scale.setScalar(Math.max(0.001, s));

      // Gentle float & tilt
      const bob = Math.sin((t - startT) * 3.8) * 0.035;
      group.position.y = (group.userData.baseY ?? group.position.y) + bob;

      if (cameraPos) {
        group.lookAt(cameraPos.x, group.position.y + 0.12, cameraPos.z);
      }
      group.rotation.z += Math.sin((t - startT) * 2.6) * 0.035;
    },
    setAnchor(x, y, z) {
      group.position.set(x, y, z);
      group.userData.baseY = y;
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Lower-Third White-on-Black-Outline Word-Synced Captions (1080x1920 HUD)
// ---------------------------------------------------------------------------
const CAPTION_PHRASES = [
  // 0.0s – 3.0s
  { start: 0.28, end: 1.48, words: ["You", "can't", "hate", "yourself"] },
  { start: 1.48, end: 2.75, words: ["into", "changing."] },

  // 3.0s – 7.2s
  { start: 3.20, end: 4.45, words: ["A", "famous", "therapist"] },
  { start: 4.45, end: 5.52, words: ["found", "what", "works", "instead,"] },
  { start: 5.52, end: 7.12, words: ["and", "it", "sounds", "backwards."] },

  // 7.2s – 11.5s
  { start: 7.28, end: 8.75, words: ["Carl", "Rogers", "spent", "years"] },
  { start: 8.75, end: 9.85, words: ["listening", "to", "people,"] },
  { start: 9.85, end: 11.48, words: ["and", "he", "noticed", "a", "strange", "thing:"] },

  // 11.5s – 16.2s
  { start: 11.88, end: 13.38, words: ["the", "ones", "who", "fought", "who", "they", "were"] },
  { start: 13.38, end: 14.35, words: ["stayed", "stuck."] },
  { start: 14.35, end: 16.15, words: ["All", "their", "energy", "went", "into", "the", "fight."] },

  // 16.2s – 23.3s
  { start: 16.30, end: 18.05, words: ["But", "when", "someone", "could", "finally", "say,"] },
  { start: 18.05, end: 19.65, words: ["'This", "is", "me,"] },
  { start: 19.65, end: 20.65, words: ["right", "now,'"] },
  { start: 20.65, end: 21.85, words: ["something", "let", "go,"] },
  { start: 21.85, end: 23.25, words: ["and", "they", "started", "to", "move."] },

  // 23.3s – 30.2s
  { start: 23.85, end: 25.85, words: ["He", "called", "it", "a", "curious", "paradox:"] },
  { start: 25.85, end: 28.25, words: ["when", "I", "accept", "myself", "just", "as", "I", "am,"] },
  { start: 28.35, end: 30.08, words: ["then", "I", "can", "change."] },

  // 30.2s – 35.2s
  { start: 30.65, end: 31.88, words: ["Studies", "since", "agree:"] },
  { start: 31.88, end: 33.65, words: ["people", "who", "are", "kind", "to", "themselves"] },
  { start: 33.65, end: 35.18, words: ["after", "a", "mistake", "try", "harder", "to", "fix", "it."] },

  // 35.2s – 42.0s (voice concludes ~39.6s, piano outro holds cleanly to 42.0s)
  { start: 35.32, end: 37.55, words: ["So", "accepting", "yourself", "is", "not", "giving", "up."] },
  { start: 37.65, end: 40.35, words: ["It", "is", "where", "change", "begins."] },
];

export function renderCaptionsHUD(ctx, t) {
  ctx.clearRect(0, 0, 1080, 1920);

  const phrase = CAPTION_PHRASES.find((p) => t >= p.start && t <= p.end);
  if (!phrase) return;

  const duration = phrase.end - phrase.start;
  const rel = clamp01((t - phrase.start) / Math.max(0.01, duration * 0.86));
  const activeIdx = Math.min(phrase.words.length - 1, Math.floor(rel * phrase.words.length));

  // Pop-in animation at start of phrase
  const pop = clamp01((t - phrase.start) / 0.11);
  const scale = 0.92 + 0.08 * easeOutBack(pop);

  ctx.save();
  const baseFont = '900 62px "Arial Black", "Liberation Sans", Impact, sans-serif';
  ctx.font = baseFont;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  // Wrap phrase words into 1 or 2 balanced lines within 900px max width
  const maxWidth = 880;
  const spaceW = 22;
  const lines = [];
  let currentLine = [];
  let currentW = 0;

  phrase.words.forEach((word, idx) => {
    const w = ctx.measureText(word).width;
    if (currentLine.length > 0 && currentW + spaceW + w > maxWidth) {
      lines.push({ items: currentLine, totalW: currentW });
      currentLine = [{ word, w, idx }];
      currentW = w;
    } else {
      if (currentLine.length > 0) currentW += spaceW;
      currentLine.push({ word, w, idx });
      currentW += w;
    }
  });
  if (currentLine.length > 0) {
    lines.push({ items: currentLine, totalW: currentW });
  }

  const centerY = 1565;
  const lineH = 78;
  const startY = centerY - ((lines.length - 1) * lineH) / 2;

  ctx.translate(540, centerY);
  ctx.scale(scale, scale);
  ctx.translate(-540, -centerY);

  lines.forEach((line, lineIdx) => {
    let cursorX = 540 - line.totalW / 2;
    const y = startY + lineIdx * lineH;

    for (const item of line.items) {
      const isSpoken = item.idx <= activeIdx;
      const isCurrent = item.idx === activeIdx;

      ctx.save();
      const cx = cursorX + item.w / 2;
      if (isCurrent) {
        ctx.translate(cx, y);
        ctx.scale(1.07, 1.07);
        ctx.translate(-cx, -y);
      }

      // Drop shadow for crisp separation on bright floors/grass
      ctx.fillStyle = 'rgba(10, 14, 22, 0.55)';
      ctx.strokeStyle = '#0f131c';
      ctx.lineWidth = 17;
      ctx.strokeText(item.word, cursorX, y + 5);

      // Thick black comic outline
      ctx.strokeStyle = '#11151f';
      ctx.lineWidth = 15;
      ctx.strokeText(item.word, cursorX, y);

      // Crisp white fill (warm gold tint on currently spoken word)
      ctx.fillStyle = isCurrent ? '#ffe566' : isSpoken ? '#ffffff' : 'rgba(255,255,255,0.82)';
      ctx.fillText(item.word, cursorX, y);

      ctx.restore();
      cursorX += item.w + spaceW;
    }
  });

  ctx.restore();
}
