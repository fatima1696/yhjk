import * as THREE from 'three';
import { toonMat, addOutline } from './toon.js';

/**
 * Deterministic PRNG so procedural textures are 100% identical across frames & OS runners.
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1. Hardwood planks with rich woodgrain fibers, board seams & knots.
 */
export function makeHardwoodTexture(repeatX = 3, repeatY = 3, tone = 'warm') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(tone === 'dark' ? 9102 : 4201);

  const palettes =
    tone === 'dark'
      ? ['#6f472b', '#7b5032', '#633e24', '#845838']
      : ['#b57d4c', '#c38956', '#a87041', '#cc9360'];

  const rows = 6;
  const rowH = c.height / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const joints = [0, Math.floor(140 + rng() * 120) + (r % 2) * 110, 512].sort((a, b) => a - b);
    for (let j = 0; j < joints.length - 1; j++) {
      const x0 = joints[j];
      const w = joints[j + 1] - x0;
      ctx.fillStyle = palettes[(r + j) % palettes.length];
      ctx.fillRect(x0, y, w, rowH);

      // Woodgrain streaks
      for (let g = 0; g < 18; g++) {
        const gy = y + 4 + ((g / 18) * (rowH - 8));
        ctx.strokeStyle = g % 3 === 0 ? 'rgba(62,34,14,0.22)' : 'rgba(255,225,185,0.14)';
        ctx.lineWidth = 1.2 + rng() * 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        const wave = (rng() - 0.5) * 7;
        ctx.bezierCurveTo(x0 + w * 0.33, gy + wave, x0 + w * 0.66, gy - wave, x0 + w, gy);
        ctx.stroke();
      }

      // Occasional knot
      if (rng() > 0.42 && w > 90) {
        const kx = x0 + 35 + rng() * (w - 70);
        const ky = y + 18 + rng() * (rowH - 36);
        ctx.fillStyle = 'rgba(58,30,12,0.55)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 10, 6, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(58,30,12,0.32)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, 18, 10, 0.15, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Vertical plank joint
      ctx.fillStyle = 'rgba(40,22,10,0.65)';
      ctx.fillRect(x0, y, 2.5, rowH);
    }
    // Horizontal plank groove + subtle highlight
    ctx.fillStyle = 'rgba(38,20,9,0.72)';
    ctx.fillRect(0, y, c.width, 3);
    ctx.fillStyle = 'rgba(255,232,200,0.18)';
    ctx.fillRect(0, y + 3, c.width, 2);
  }

  return finalizeTexture(c, repeatX, repeatY);
}

/**
 * 2. Wall paneling with textured upper plaster/wallpaper, chair rail, wainscot panels & baseboard.
 */
export function makeWallPanelingTexture({
  upper = '#e8dfd1',
  stripe = '#ded3c1',
  wainscot = '#8a5d3b',
  panelInner = '#7a5031',
  baseboard = '#5c3a21',
  repeatX = 3,
} = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(7712);

  // Upper wall (top 60%)
  const splitY = 308;
  ctx.fillStyle = upper;
  ctx.fillRect(0, 0, 512, splitY);

  // Subtle vertical wallpaper stripes & plaster grain
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = stripe;
    ctx.fillRect(x, 0, 12, splitY);
  }
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(60,45,30,0.05)';
    ctx.fillRect(rng() * 512, rng() * splitY, 3, 3);
  }

  // Crown molding at top
  ctx.fillStyle = baseboard;
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(0, 12, 512, 4);

  // Lower wainscot paneling
  ctx.fillStyle = wainscot;
  ctx.fillRect(0, splitY, 512, 512 - splitY);

  // Chair rail molding
  ctx.fillStyle = baseboard;
  ctx.fillRect(0, splitY - 6, 512, 14);
  ctx.fillStyle = 'rgba(255,240,220,0.26)';
  ctx.fillRect(0, splitY - 6, 512, 4);

  // Recessed wainscot boxes
  const panels = 4;
  const pw = 512 / panels;
  for (let p = 0; p < panels; p++) {
    const px = p * pw + 14;
    const py = splitY + 20;
    const w = pw - 28;
    const h = 512 - splitY - 66;
    ctx.fillStyle = panelInner;
    ctx.fillRect(px, py, w, h);
    ctx.strokeStyle = 'rgba(35,18,8,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, w, h);
    ctx.strokeStyle = 'rgba(255,230,200,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 4, py + 4, w - 8, h - 8);
  }

  // Baseboard at bottom
  ctx.fillStyle = baseboard;
  ctx.fillRect(0, 474, 512, 38);
  ctx.fillStyle = 'rgba(255,235,210,0.22)';
  ctx.fillRect(0, 474, 512, 4);
  ctx.fillStyle = 'rgba(20,10,4,0.45)';
  ctx.fillRect(0, 506, 512, 6);

  return finalizeTexture(c, repeatX, 1);
}

/**
 * 3. Woven rug with cross-hatch threads, geometric medallion pattern & border.
 */
export function makeWovenRugTexture({
  bg = '#3b6e8c',
  border = '#e07a5f',
  accent = '#f2cc8f',
  dark = '#22384a',
} = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(3319);

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Border bands
  ctx.strokeStyle = border;
  ctx.lineWidth = 26;
  ctx.strokeRect(26, 26, 460, 460);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(48, 48, 416, 416);

  // Geometric diamond trellis inside
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  for (let gx = 96; gx <= 416; gx += 80) {
    for (let gy = 96; gy <= 416; gy += 80) {
      ctx.fillStyle = ((gx + gy) / 80) % 2 === 0 ? border : dark;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 24);
      ctx.lineTo(gx + 24, gy);
      ctx.lineTo(gx, gy + 24);
      ctx.lineTo(gx - 24, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Woven fiber texture overlay
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(15,20,30,0.09)';
    ctx.fillRect(0, y, 512, 2);
  }
  for (let x = 0; x < 512; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(15,20,30,0.08)';
    ctx.fillRect(x, 0, 2, 512);
  }
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = 'rgba(255,248,230,0.08)';
    ctx.fillRect(rng() * 512, rng() * 512, 4, 2);
  }

  return finalizeTexture(c, 1, 1);
}

/**
 * 4a. Mottled sunlit meadow grass texture with clover patches & blade strokes.
 */
export function makeGrassTexture(repeatX = 5, repeatY = 5) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(5510);

  ctx.fillStyle = '#5eb352';
  ctx.fillRect(0, 0, 512, 512);

  const greens = ['#4c9e42', '#71c65e', '#82d168', '#3f8c38', '#98dc74'];
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = greens[i % greens.length];
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(rng() * 512, rng() * 512, 14 + rng() * 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;

  // Crisp grass blade ticks
  for (let i = 0; i < 1400; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.strokeStyle = i % 3 === 0 ? '#357a2f' : '#9be378';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 6, y - 6 - rng() * 7);
    ctx.stroke();
  }

  return finalizeTexture(c, repeatX, repeatY);
}

/**
 * 4b. Instanced 3D cel-shaded grass tufts (multi-blade clusters) for rich foreground depth.
 */
export function createGrassTufts({
  count = 220,
  seed = 808,
  samplePosition,
} = {}) {
  const rng = mulberry32(seed);
  // Build a 3-blade merged grass tuft geometry
  const blade1 = new THREE.ConeGeometry(0.055, 0.34, 4);
  blade1.translate(0, 0.17, 0);

  const blade2 = new THREE.ConeGeometry(0.045, 0.27, 4);
  blade2.translate(0, 0.135, 0);
  blade2.rotateZ(0.32);
  blade2.translate(0.05, 0, 0.02);

  const blade3 = new THREE.ConeGeometry(0.045, 0.25, 4);
  blade3.translate(0, 0.125, 0);
  blade3.rotateZ(-0.34);
  blade3.rotateY(0.5);
  blade3.translate(-0.05, 0, -0.02);

  const merged = mergeSimpleGeometries([blade1, blade2, blade3]);
  const mat = toonMat(0xffffff);
  const inst = new THREE.InstancedMesh(merged, mat, count);
  inst.castShadow = false;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color('#53ad46'),
    new THREE.Color('#6ac458'),
    new THREE.Color('#80d466'),
    new THREE.Color('#44983a'),
  ];

  let placed = 0;
  let guard = 0;
  while (placed < count && guard < count * 8) {
    guard++;
    const pos = samplePosition ? samplePosition(rng, placed) : [(rng() - 0.5) * 10, 0, (rng() - 0.5) * 12];
    if (!pos) continue;
    dummy.position.set(pos[0], pos[1], pos[2]);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    const s = 0.75 + rng() * 0.7;
    dummy.scale.set(s, s * (0.85 + rng() * 0.45), s);
    dummy.updateMatrix();
    inst.setMatrixAt(placed, dummy.matrix);
    inst.setColorAt(placed, palette[placed % palette.length]);
    placed++;
  }
  inst.count = placed;
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  addOutline(inst, 0.012);
  return inst;
}

function mergeSimpleGeometries(geoms) {
  let totalVerts = 0;
  const nonIndexed = geoms.map((g) => {
    const ni = g.index ? g.toNonIndexed() : g;
    totalVerts += ni.attributes.position.count;
    return ni;
  });
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (const g of nonIndexed) {
    pos.set(g.attributes.position.array, offset * 3);
    norm.set(g.attributes.normal.array, offset * 3);
    offset += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  return out;
}

/**
 * 5. Brick / warm troweled stucco wall texture.
 */
export function makeBrickStuccoTexture(mode = 'brick', repeatX = 3, repeatY = 3) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(mode === 'brick' ? 6112 : 6119);

  if (mode === 'stucco') {
    ctx.fillStyle = '#efe5d4';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(130,105,78,0.11)';
      ctx.beginPath();
      ctx.arc(rng() * 512, rng() * 512, 2 + rng() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Exposed brick patches for hand-crafted charm
    const bricks = ['#c46347', '#b5543a', '#cf7153'];
    for (let b = 0; b < 7; b++) {
      const bx = 30 + rng() * 400;
      const by = 40 + rng() * 410;
      ctx.fillStyle = bricks[b % bricks.length];
      ctx.fillRect(bx, by, 54, 24);
      ctx.strokeStyle = '#d9ccb8';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx, by, 54, 24);
    }
  } else {
    // Classic warm brick with mortar
    ctx.fillStyle = '#d9cfc1';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 8;
    const cols = 4;
    const rh = 512 / rows;
    const cw = 512 / cols;
    const tones = ['#b8523b', '#c96248', '#a64731', '#d16d52'];
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + shift + 4;
        const y = r * rh + 4;
        ctx.fillStyle = tones[Math.floor(rng() * tones.length)];
        ctx.fillRect(x, y, cw - 8, rh - 8);
        ctx.fillStyle = 'rgba(255,220,195,0.16)';
        ctx.fillRect(x + 2, y + 2, cw - 12, 5);
      }
    }
  }

  return finalizeTexture(c, repeatX, repeatY);
}

/**
 * 6. Printed book spines texture (gold foil bands, title labels, cloth grain).
 */
export function makeBookSpineTexture(variant = 0) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  const palettes = [
    { cloth: '#8b2e2e', band: '#f0c76e', label: '#f8eed8' },
    { cloth: '#254e70', band: '#e8b959', label: '#f5efe0' },
    { cloth: '#2f6b4f', band: '#f2cc78', label: '#faf2e1' },
    { cloth: '#6b4278', band: '#edc46b', label: '#f6eedc' },
    { cloth: '#9c5a25', band: '#f5d587', label: '#fff7e5' },
    { cloth: '#385864', band: '#e6a856', label: '#f4ecd8' },
  ];
  const p = palettes[variant % palettes.length];

  ctx.fillStyle = p.cloth;
  ctx.fillRect(0, 0, 128, 256);

  // Gold foil binding ribs
  ctx.fillStyle = p.band;
  for (const ry of [24, 38, 198, 214, 228]) {
    ctx.fillRect(10, ry, 108, 6);
  }

  // Title plaque
  ctx.fillStyle = p.label;
  ctx.fillRect(18, 58, 92, 74);
  ctx.strokeStyle = p.band;
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 58, 92, 74);

  // Faux printed title lines
  ctx.fillStyle = '#1f2430';
  ctx.fillRect(28, 74, 72, 8);
  ctx.fillRect(34, 90, 60, 7);
  ctx.fillRect(42, 106, 44, 6);

  // Volume emblem
  ctx.fillStyle = p.band;
  ctx.beginPath();
  ctx.arc(64, 165, 14, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, 1, 1);
}

/**
 * 7. Framed Carl Rogers diploma texture with parchment border, typography & red wax seal.
 */
export function makeDiplomaTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f8efd9';
  ctx.fillRect(0, 0, 512, 384);

  // Double ornate border
  ctx.strokeStyle = '#8b6a3e';
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, 468, 340);
  ctx.strokeStyle = '#c59b52';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 440, 312);

  ctx.fillStyle = '#242936';
  ctx.textAlign = 'center';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('CLINICAL PSYCHOLOGY', 256, 92);

  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#5a4630';
  ctx.fillText('Awarded to', 256, 134);

  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillStyle = '#1a1f2b';
  ctx.fillText('Carl R. Rogers, Ph.D.', 256, 182);

  // Faux script lines
  ctx.fillStyle = 'rgba(45,40,35,0.45)';
  ctx.fillRect(110, 214, 292, 5);
  ctx.fillRect(136, 232, 240, 5);
  ctx.fillRect(156, 250, 200, 5);

  // Gold & crimson wax seal with ribbons
  ctx.fillStyle = '#b92b27';
  ctx.beginPath();
  ctx.moveTo(380, 296);
  ctx.lineTo(364, 346);
  ctx.lineTo(382, 336);
  ctx.lineTo(398, 346);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#d3362f';
  ctx.beginPath();
  ctx.arc(380, 294, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f0c465';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Signature line
  ctx.strokeStyle = '#2c2520';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(100, 308);
  ctx.bezierCurveTo(130, 286, 160, 320, 210, 298);
  ctx.stroke();

  return finalizeTexture(c, 1, 1);
}

/**
 * 8. Coffee or mud splatter texture on transparent alpha canvas.
 */
export function makeSplatterTexture(kind = 'coffee') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(kind === 'mud' ? 4040 : 2020);

  const mainColor = kind === 'mud' ? '#543822' : '#5e3418';
  const rimColor = kind === 'mud' ? '#362112' : '#3d1f0c';
  const hiColor = kind === 'mud' ? '#7a5538' : '#8d552e';

  ctx.clearRect(0, 0, 512, 512);

  // Outer dark outline blob
  const blobs = [];
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 50 + rng() * 95;
    blobs.push({
      x: 256 + Math.cos(ang) * dist,
      y: 256 + Math.sin(ang) * dist,
      r: 36 + rng() * 48,
    });
  }

  ctx.fillStyle = rimColor;
  ctx.beginPath();
  ctx.arc(256, 256, 128, 0, Math.PI * 2);
  ctx.fill();
  for (const b of blobs) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r + 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.arc(256, 256, 120, 0, Math.PI * 2);
  ctx.fill();
  for (const b of blobs) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radial splash droplets
  for (let d = 0; d < 22; d++) {
    const ang = rng() * Math.PI * 2;
    const dist = 165 + rng() * 70;
    const dx = 256 + Math.cos(ang) * dist;
    const dy = 256 + Math.sin(ang) * dist;
    const dr = 8 + rng() * 15;
    ctx.fillStyle = rimColor;
    ctx.beginPath();
    ctx.arc(dx, dy, dr + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy cel highlight crescent
  ctx.fillStyle = hiColor;
  ctx.beginPath();
  ctx.ellipse(215, 210, 42, 18, -0.45, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(c, 1, 1);
}

/**
 * 9. Metallic brushed brass sheen texture for lamp, gears & plaques.
 */
export function makeBrassTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0.0, '#b58428');
  grad.addColorStop(0.28, '#f6d57a');
  grad.addColorStop(0.5, '#d59f38');
  grad.addColorStop(0.75, '#ffe79e');
  grad.addColorStop(1.0, '#9e6f1e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Concentric brushed lathe rings
  for (let r = 10; r < 180; r += 6) {
    ctx.strokeStyle = r % 12 === 0 ? 'rgba(255,250,220,0.22)' : 'rgba(90,58,10,0.16)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  return finalizeTexture(c, 1, 1);
}

/**
 * 10. Herringbone tweed fabric texture for Carl Rogers' vintage jacket.
 */
export function makeTweedTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#7c654f';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      ctx.strokeStyle = (x / 16) % 2 === 0 ? '#5c4937' : '#9c8369';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if ((x / 16) % 2 === 0) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + 16, y + 16);
      } else {
        ctx.moveTo(x + 16, y);
        ctx.lineTo(x, y + 16);
      }
      ctx.stroke();
    }
  }

  return finalizeTexture(c, 3, 3);
}

/**
 * 11. Woven denim texture for main character's cuffed jeans.
 */
export function makeDenimTexture(tint = '#335c85') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  for (let i = -128; i < 256; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
  }
  return finalizeTexture(c, 2, 2);
}

/**
 * 12. Bold painted wooden / placard sign texture (FIGHT, ACCEPT, CHANGE, START).
 */
export function makeSignTexture({
  text = 'ACCEPT',
  bg = '#f6efe0',
  border = '#232834',
  fg = '#1d222e',
  width = 512,
  height = 256,
} = {}) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle wood/paper grain lines
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let y = 12; y < height; y += 22) {
    ctx.fillRect(0, y, width, 3);
  }

  ctx.strokeStyle = border;
  ctx.lineWidth = 16;
  ctx.strokeRect(12, 12, width - 24, height - 24);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.floor(height * 0.44)}px "Arial Black", Impact, sans-serif`;
  ctx.fillText(text, width / 2, height / 2 + 4);

  return finalizeTexture(c, 1, 1);
}

/**
 * 13. Sketchpad page texture ('initial' | 'improved') for the Bright Workshop Table scene.
 */
export function makeSketchpadTexture(mode = 'initial') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fcf9f0';
  ctx.fillRect(0, 0, 512, 512);

  // Graph grid lines
  ctx.strokeStyle = 'rgba(110, 160, 210, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 32; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Spiral binding holes at top
  ctx.fillStyle = '#333a48';
  for (let x = 36; x < 490; x += 42) {
    ctx.beginPath();
    ctx.arc(x, 22, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (mode === 'initial') {
    // Rough first draft sketch of a little house/bridge
    ctx.strokeStyle = '#2d3748';
    ctx.lineWidth = 7;
    ctx.strokeRect(150, 210, 200, 160);
    ctx.beginPath();
    ctx.moveTo(130, 210);
    ctx.lineTo(250, 120);
    ctx.lineTo(370, 210);
    ctx.closePath();
    ctx.stroke();
  } else {
    // Vibrant improved architectural star/sunburst + crisp house design!
    ctx.strokeStyle = '#1f6feb';
    ctx.lineWidth = 9;
    ctx.strokeRect(130, 200, 252, 175);
    ctx.fillStyle = 'rgba(255, 196, 61, 0.35)';
    ctx.fillRect(135, 205, 242, 165);

    ctx.beginPath();
    ctx.moveTo(110, 200);
    ctx.lineTo(256, 95);
    ctx.lineTo(402, 200);
    ctx.closePath();
    ctx.fillStyle = 'rgba(224, 122, 95, 0.45)';
    ctx.fill();
    ctx.stroke();

    // Door & windows + checkmark star
    ctx.strokeRect(230, 285, 52, 90);
    ctx.strokeRect(156, 232, 50, 50);
    ctx.strokeRect(306, 232, 50, 50);

    ctx.strokeStyle = '#2da44e';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(375, 425);
    ctx.lineTo(405, 455);
    ctx.lineTo(462, 392);
    ctx.stroke();
  }

  return finalizeTexture(c, 1, 1);
}

/**
 * 14. Framed wall art canvas texture for Living Room & Bedroom.
 */
export function makeWallArtTexture(variant = 0) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f5efe2';
  ctx.fillRect(0, 0, 256, 320);

  if (variant === 0) {
    // Mid-century sun & hills print
    ctx.fillStyle = '#f2b857';
    ctx.beginPath();
    ctx.arc(128, 125, 58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#528265';
    ctx.beginPath();
    ctx.moveTo(20, 285);
    ctx.quadraticCurveTo(95, 175, 236, 285);
    ctx.fill();

    ctx.fillStyle = '#2d536b';
    ctx.beginPath();
    ctx.moveTo(20, 285);
    ctx.quadraticCurveTo(175, 205, 236, 285);
    ctx.fill();
  } else {
    // Geometric botanical leaf print
    ctx.fillStyle = '#df8563';
    ctx.fillRect(36, 36, 184, 248);
    ctx.fillStyle = '#2b5d46';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(128 + (i % 2 ? 22 : -22), 82 + i * 40, 34, 14, i % 2 ? -0.5 : 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#f7efe1';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(128, 60);
    ctx.lineTo(128, 265);
    ctx.stroke();
  }

  return finalizeTexture(c, 1, 1);
}
