import * as THREE from 'three';
import { toonMat, addOutline, addCreaseLines } from './toon.js';
import {
  makeHardwoodTexture,
  makeWallPanelingTexture,
  makeWovenRugTexture,
  makeGrassTexture,
  createGrassTufts,
  makeBrickStuccoTexture,
  makeBookSpineTexture,
  makeDiplomaTexture,
  makeSplatterTexture,
  makeBrassTexture,
  makeSignTexture,
  makeSketchpadTexture,
  makeWallArtTexture,
} from './textures.js';

// ---------------------------------------------------------------------------
// Shared Reusable Prop Builders
// ---------------------------------------------------------------------------
function createSunlitWindow(width = 1.35, height = 1.55, frameColor = 0xf4ede0) {
  const g = new THREE.Group();
  const frameMat = toonMat(frameColor);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });

  const pane = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.05), skyMat);
  pane.userData.noOutline = true;
  g.add(pane);

  const barT = 0.075;
  const top = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, barT, 0.11), frameMat);
  top.position.y = height / 2;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, barT * 1.2, 0.15), frameMat);
  bot.position.y = -height / 2;
  const left = new THREE.Mesh(new THREE.BoxGeometry(barT, height, 0.11), frameMat);
  left.position.x = -width / 2;
  const right = new THREE.Mesh(new THREE.BoxGeometry(barT, height, 0.11), frameMat);
  right.position.x = width / 2;
  const midH = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, 0.09), frameMat);
  const midV = new THREE.Mesh(new THREE.BoxGeometry(0.045, height, 0.09), frameMat);
  g.add(top, bot, left, right, midH, midV);

  // Soft translucent volumetric sunbeam wedge
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff0b3,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.ConeGeometry(1.35, 3.4, 4, 1, true);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.userData.noOutline = true;
  beam.rotation.z = -0.68;
  beam.rotation.y = Math.PI / 4;
  beam.position.set(1.05, -0.75, 0.35);
  g.add(beam);

  addOutline(g, 0.012);
  return g;
}

function createBookshelf(width = 1.25, height = 2.25, depth = 0.36, woodColor = 0x6e472b) {
  const g = new THREE.Group();
  const woodMat = toonMat(woodColor);

  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.04), toonMat(0x4a2e1b));
  back.position.set(0, height / 2, -depth / 2 + 0.02);
  back.receiveShadow = true;
  g.add(back);

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.06, height, depth), woodMat);
    wall.position.set(side * (width / 2 - 0.03), height / 2, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    addCreaseLines(wall);
    g.add(wall);
  }

  const shelves = 5;
  const bookMats = [0, 1, 2, 3, 4, 5].map((i) =>
    toonMat(0xffffff, { map: makeBookSpineTexture(i) })
  );

  for (let s = 0; s <= shelves; s++) {
    const sy = 0.06 + (s / shelves) * (height - 0.12);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.05, depth + 0.02), woodMat);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    addCreaseLines(plank);
    g.add(plank);

    if (s < shelves) {
      // Populate shelf row with varied printed-spine books
      let bx = -width / 2 + 0.11;
      let idx = s * 3;
      while (bx < width / 2 - 0.14) {
        const bw = 0.065 + ((idx * 17) % 5) * 0.012;
        const bh = 0.25 + ((idx * 13) % 4) * 0.028;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, depth * 0.76),
          bookMats[idx % bookMats.length]
        );
        book.position.set(bx + bw / 2, sy + 0.025 + bh / 2, 0.02);
        if (idx % 7 === 6 && bx < width / 2 - 0.24) {
          book.rotation.z = -0.18;
          book.position.x += 0.03;
        }
        book.castShadow = true;
        g.add(book);
        bx += bw + 0.008;
        idx++;
      }
    }
  }

  addOutline(g, 0.012);
  return g;
}

function createPottedPlant(scale = 1.0) {
  const g = new THREE.Group();
  const potMat = toonMat(0xc96442);
  const soilMat = toonMat(0x47301f);
  const leafMat1 = toonMat(0x3c8d47);
  const leafMat2 = toonMat(0x56ad59);

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.34, 14), potMat);
  pot.position.y = 0.17;
  pot.castShadow = true;
  g.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.22, 0.055, 14), potMat);
  rim.position.y = 0.33;
  g.add(rim);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.03, 12), soilMat);
  soil.position.y = 0.34;
  g.add(soil);

  const leafConfigs = [
    { a: 0.0, tilt: 0.45, h: 0.55, s: 1.0 },
    { a: 1.1, tilt: 0.58, h: 0.48, s: 0.92 },
    { a: 2.2, tilt: 0.40, h: 0.62, s: 1.05 },
    { a: 3.3, tilt: 0.62, h: 0.46, s: 0.88 },
    { a: 4.4, tilt: 0.48, h: 0.58, s: 0.96 },
    { a: 5.4, tilt: 0.52, h: 0.50, s: 0.90 },
  ];
  leafConfigs.forEach((cfg, idx) => {
    const stemPivot = new THREE.Group();
    stemPivot.position.y = 0.34;
    stemPivot.rotation.y = cfg.a;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, cfg.h, 6), leafMat1);
    stem.position.set(0, cfg.h / 2, 0);
    stem.rotation.x = cfg.tilt * 0.45;
    stemPivot.add(stem);

    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.14 * cfg.s, 10, 8),
      idx % 2 === 0 ? leafMat1 : leafMat2
    );
    leaf.scale.set(0.85, 0.22, 1.55);
    leaf.position.set(0, cfg.h * 0.92, cfg.tilt * 0.32);
    leaf.rotation.x = cfg.tilt;
    leaf.castShadow = true;
    stemPivot.add(leaf);

    g.add(stemPivot);
  });

  g.scale.setScalar(scale);
  addOutline(g, 0.012);
  return g;
}

function createFramedArt(tex, width = 0.72, height = 0.88, frameColor = 0x5c3a21) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, height + 0.1, 0.05), toonMat(frameColor));
  frame.castShadow = true;
  addCreaseLines(frame);
  g.add(frame);

  const canvasMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    toonMat(0xffffff, { map: tex })
  );
  canvasMesh.userData.noOutline = true;
  canvasMesh.position.z = 0.028;
  g.add(canvasMesh);

  addOutline(frame, 0.012);
  return g;
}

function createGearGeometry(teeth = 12, outerR = 0.26, innerR = 0.20, holeR = 0.06, depth = 0.055) {
  const shape = new THREE.Shape();
  const steps = teeth * 4;
  for (let i = 0; i < steps; i++) {
    const a0 = (i / steps) * Math.PI * 2;
    const mod = i % 4;
    const r = mod === 1 || mod === 2 ? outerR : innerR;
    const x = Math.cos(a0) * r;
    const y = Math.sin(a0) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

// ---------------------------------------------------------------------------
// SET 1: Cozy Bedroom (0.0s – 3.0s)
// ---------------------------------------------------------------------------
export function buildBedroomSet() {
  const group = new THREE.Group();

  const floorTex = makeHardwoodTexture(4, 4, 'warm');
  const wallTex = makeWallPanelingTexture({
    upper: '#d9e4dd',
    stripe: '#cddad2',
    wainscot: '#b98b5f',
    panelInner: '#a7794e',
    baseboard: '#7d5533',
    repeatX: 3,
  });
  const rugTex = makeWovenRugTexture({
    bg: '#3f6f8c',
    border: '#e27d60',
    accent: '#f4d18c',
    dark: '#254256',
  });

  // Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), toonMat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  group.add(floor);

  // Woven Rug
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.022, 2.35), toonMat(0xffffff, { map: rugTex }));
  rug.position.set(0, 0.012, -0.55);
  rug.receiveShadow = true;
  group.add(rug);

  // Left & Right Textured Walls + Ceiling so zero blank sky ever shows
  const wallMat = toonMat(0xffffff, { map: wallTex });
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.0), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.65, 2.0, 0);
  leftWall.receiveShadow = true;
  leftWall.userData.noOutline = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.0), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.65, 2.0, 0);
  rightWall.receiveShadow = true;
  rightWall.userData.noOutline = true;
  group.add(rightWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), toonMat(0xf4efe6));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.0, 0);
  ceiling.userData.noOutline = true;
  group.add(ceiling);

  // Back wall split around central mirror aperture (x in [-0.52, 0.52], y in [0.18, 2.02])
  // so an actual 3D cel-shaded reflection room sits seamlessly behind the glass!
  const backLeft = new THREE.Mesh(new THREE.PlaneGeometry(2.13, 4.0), wallMat);
  backLeft.position.set(-1.585, 2.0, -1.85);
  backLeft.receiveShadow = true;
  backLeft.userData.noOutline = true;
  group.add(backLeft);

  const backRight = new THREE.Mesh(new THREE.PlaneGeometry(2.13, 4.0), wallMat);
  backRight.position.set(1.585, 2.0, -1.85);
  backRight.receiveShadow = true;
  backRight.userData.noOutline = true;
  group.add(backRight);

  const backTop = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 2.0), wallMat);
  backTop.position.set(0, 3.0, -1.85);
  backTop.userData.noOutline = true;
  group.add(backTop);

  const backBot = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.20), toonMat(0x7d5533));
  backBot.position.set(0, 0.10, -1.85);
  backBot.userData.noOutline = true;
  group.add(backBot);

  // Reflected alcove behind mirror (z = -1.85 to -4.2)
  const alcFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), toonMat(0xffffff, { map: floorTex }));
  alcFloor.rotation.x = -Math.PI / 2;
  alcFloor.position.set(0, 0.002, -3.1);
  alcFloor.userData.noOutline = true;
  group.add(alcFloor);

  const alcRug = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.02, 1.8), toonMat(0xffffff, { map: rugTex }));
  alcRug.position.set(0, 0.012, -2.95);
  alcRug.userData.noOutline = true;
  group.add(alcRug);

  const alcBackWall = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.8), wallMat);
  alcBackWall.position.set(0, 1.9, -4.1);
  alcBackWall.userData.noOutline = true;
  group.add(alcBackWall);

  // Full-Length Wooden Mirror Frame at z = -1.83
  const mirrorFrame = new THREE.Group();
  mirrorFrame.position.set(0, 0, -1.83);
  const oakMat = toonMat(0x7c4e2b);
  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.96, 0.12), oakMat);
  fL.position.set(-0.56, 1.08, 0);
  const fR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.96, 0.12), oakMat);
  fR.position.set(0.56, 1.08, 0);
  const fT = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.13, 0.14), oakMat);
  fT.position.set(0, 2.06, 0);
  const fB = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.11, 0.14), oakMat);
  fB.position.set(0, 0.14, 0);
  // Stand feet
  for (const s of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.36), oakMat);
    foot.position.set(s * 0.56, 0.08, 0.06);
    mirrorFrame.add(foot);
  }
  mirrorFrame.add(fL, fR, fT, fB);

  // Semi-transparent cel glass pane with diagonal white sheen streaks
  const sheenCanvas = document.createElement('canvas');
  sheenCanvas.width = 256;
  sheenCanvas.height = 512;
  const sctx = sheenCanvas.getContext('2d');
  sctx.fillStyle = 'rgba(195, 232, 255, 0.14)';
  sctx.fillRect(0, 0, 256, 512);
  sctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  sctx.beginPath();
  sctx.moveTo(30, 0);
  sctx.lineTo(75, 0);
  sctx.lineTo(0, 150);
  sctx.lineTo(0, 70);
  sctx.closePath();
  sctx.fill();
  sctx.beginPath();
  sctx.moveTo(190, 0);
  sctx.lineTo(245, 0);
  sctx.lineTo(40, 410);
  sctx.lineTo(-10, 410);
  sctx.closePath();
  sctx.fill();
  const sheenTex = new THREE.CanvasTexture(sheenCanvas);
  sheenTex.colorSpace = THREE.SRGBColorSpace;

  const glassMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 1.82),
    new THREE.MeshBasicMaterial({ map: sheenTex, transparent: true, depthWrite: false })
  );
  glassMesh.userData.noOutline = true;
  glassMesh.position.set(0, 1.10, 0.02);
  mirrorFrame.add(glassMesh);
  addOutline(mirrorFrame, 0.014);
  group.add(mirrorFrame);

  // Left Side: Wooden Desk + Lamp + Books + Sunlit Window
  const desk = new THREE.Group();
  desk.position.set(-1.62, 0, -1.28);
  const deskMat = toonMat(0x9c683d);
  const topPlank = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 0.68), deskMat);
  topPlank.position.y = 0.76;
  topPlank.castShadow = true;
  topPlank.receiveShadow = true;
  addCreaseLines(topPlank);
  desk.add(topPlank);
  for (const lx of [-0.52, 0.52]) {
    for (const lz of [-0.27, 0.27]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.75, 0.07), deskMat);
      leg.position.set(lx, 0.375, lz);
      leg.castShadow = true;
      desk.add(leg);
    }
  }
  // Desk lamp & notebook
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.04, 12), toonMat(0x3a6482));
  lampBase.position.set(-0.32, 0.81, -0.12);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.18, 12),
    toonMat(0xffd666, { emissive: 0x553b00, emissiveIntensity: 0.35 })
  );
  lampShade.position.set(-0.24, 1.08, -0.10);
  lampShade.rotation.z = -0.35;
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 8), toonMat(0xd4a44a));
  lampArm.position.set(-0.29, 0.94, -0.11);
  lampArm.rotation.z = -0.22;
  desk.add(lampBase, lampArm, lampShade);
  addOutline(desk, 0.012);
  group.add(desk);

  const win = createSunlitWindow(1.25, 1.45);
  win.rotation.y = Math.PI / 2;
  win.position.set(-2.61, 1.95, -0.65);
  group.add(win);

  // Cozy Bed corner on far left-foreground for extra warmth
  const bed = new THREE.Group();
  bed.position.set(-1.95, 0, 0.65);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 1.75), toonMat(0xf4efe6));
  mattress.position.y = 0.32;
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 1.25), toonMat(0x4b7ea1));
  blanket.position.set(0, 0.33, 0.25);
  const pillow = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 6, 10), toonMat(0xfff9ef));
  pillow.rotation.z = Math.PI / 2;
  pillow.position.set(0, 0.54, -0.58);
  bed.add(mattress, blanket, pillow);
  addOutline(bed, 0.013);
  group.add(bed);

  // Right Side: Bookshelf + Potted Plant + Framed Botanical Art
  const shelf = createBookshelf(1.18, 2.15, 0.36, 0x825534);
  shelf.position.set(1.62, 0, -1.64);
  group.add(shelf);

  const plant = createPottedPlant(1.05);
  plant.position.set(0.92, 0, -1.52);
  group.add(plant);

  const art = createFramedArt(makeWallArtTexture(1), 0.64, 0.80, 0x7c4e2b);
  art.rotation.y = -Math.PI / 2;
  art.position.set(2.61, 1.95, -0.55);
  group.add(art);

  // Cartoon Rubber Mallet Prop (plus mirrored mallet for reflection)
  function createMallet() {
    const mg = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, 0.52, 10),
      toonMat(0xc98d52)
    );
    handle.position.y = 0.24;
    mg.add(handle);

    const headMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.28, 14),
      toonMat(0xd9433a)
    );
    headMesh.rotation.z = Math.PI / 2;
    headMesh.position.y = 0.50;
    mg.add(headMesh);

    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.118, 0.108, 0.036, 14),
        toonMat(0xf5ead4)
      );
      cap.rotation.z = Math.PI / 2;
      cap.position.set(s * 0.145, 0.50, 0);
      mg.add(cap);
    }
    addOutline(mg, 0.011);
    return mg;
  }

  const mallet = createMallet();
  const mirrorMallet = createMallet();
  group.add(mallet, mirrorMallet);

  return {
    group,
    mirrorFrame,
    mallet,
    mirrorMallet,
  };
}

// ---------------------------------------------------------------------------
// SET 2: Carl Rogers' Vintage Office + Mechanical Easel (3.0–11.5s & 23.3–30.2s)
// ---------------------------------------------------------------------------
export function buildOfficeSet() {
  const group = new THREE.Group();

  const floorTex = makeHardwoodTexture(4, 4, 'dark');
  const wallTex = makeWallPanelingTexture({
    upper: '#e6d8c3',
    stripe: '#dacab2',
    wainscot: '#6b4428',
    panelInner: '#59371f',
    baseboard: '#442815',
    repeatX: 4,
  });
  const rugTex = makeWovenRugTexture({
    bg: '#7d2e2d',
    border: '#d9a443',
    accent: '#f3dfb6',
    dark: '#2e1d24',
  });
  const brassTex = makeBrassTexture();
  const brassMat = toonMat(0xffffff, { map: brassTex });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.0), toonMat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  group.add(floor);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.022, 3.0), toonMat(0xffffff, { map: rugTex }));
  rug.position.set(0, 0.012, -0.75);
  rug.receiveShadow = true;
  group.add(rug);

  const wallMat = toonMat(0xffffff, { map: wallTex });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 4.2), wallMat);
  backWall.position.set(0, 2.1, -2.45);
  backWall.receiveShadow = true;
  backWall.userData.noOutline = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 4.2), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.1, 2.1, 0);
  leftWall.userData.noOutline = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 4.2), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.1, 2.1, 0);
  rightWall.userData.noOutline = true;
  group.add(rightWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.0), toonMat(0xefe5d4));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.2, 0);
  ceiling.userData.noOutline = true;
  group.add(ceiling);

  // Tall Floor-to-Ceiling Bookshelves
  const shelfL = createBookshelf(1.38, 2.48, 0.38, 0x5c3921);
  shelfL.position.set(-1.78, 0, -2.22);
  const shelfR = createBookshelf(1.38, 2.48, 0.38, 0x5c3921);
  shelfR.position.set(1.78, 0, -2.22);
  group.add(shelfL, shelfR);

  // Framed Carl Rogers Ph.D. Diploma centered on back wall
  const diploma = createFramedArt(makeDiplomaTexture(), 0.92, 0.70, 0x4b2e19);
  diploma.position.set(-0.08, 2.02, -2.40);
  group.add(diploma);

  // Sunlit Window on left wall
  const win = createSunlitWindow(1.35, 1.55, 0x6b4428);
  win.rotation.y = Math.PI / 2;
  win.position.set(-3.05, 1.98, -0.75);
  group.add(win);

  // Vintage Leather Armchair (behind/beside desk)
  const chair = new THREE.Group();
  chair.position.set(-0.35, 0, -1.42);
  const leatherMat = toonMat(0x2f5a44);
  const woodDark = toonMat(0x4b2e19);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.68), leatherMat);
  seat.position.y = 0.44;
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.78, 0.16), leatherMat);
  backrest.position.set(0, 0.86, -0.27);
  backrest.rotation.x = -0.08;
  chair.add(seat, backrest);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.64), leatherMat);
    arm.position.set(s * 0.38, 0.58, -0.02);
    chair.add(arm);
    for (const lz of [-0.25, 0.25]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.38, 8), woodDark);
      leg.position.set(s * 0.3, 0.19, lz);
      chair.add(leg);
    }
  }
  addOutline(chair, 0.013);
  group.add(chair);

  // Vintage Oak Partner Desk (x = -0.35, z = -0.58)
  const desk = new THREE.Group();
  desk.position.set(-0.35, 0, -0.58);
  const oakMat = toonMat(0x6c4427);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 0.82), toonMat(0x7c5030));
  deskTop.position.y = 0.76;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  addCreaseLines(deskTop);
  desk.add(deskTop);

  for (const s of [-1, 1]) {
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.74), oakMat);
    pedestal.position.set(s * 0.52, 0.36, 0);
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    addCreaseLines(pedestal);
    desk.add(pedestal);
  }
  const modesty = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.06), oakMat);
  modesty.position.set(0, 0.44, 0.24);
  desk.add(modesty);

  // Brass Banker's Lamp on desk
  const lamp = new THREE.Group();
  lamp.position.set(-0.52, 0.80, -0.14);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.04, 14), brassMat);
  const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.34, 10), brassMat);
  lStem.position.y = 0.17;
  const lShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.24, 12, 1, false, 0, Math.PI),
    toonMat(0x2d7a4f, { emissive: 0x164428, emissiveIntensity: 0.45 })
  );
  lShade.rotation.z = Math.PI / 2;
  lShade.rotation.y = Math.PI / 2;
  lShade.position.set(0, 0.33, 0.02);
  lamp.add(lBase, lStem, lShade);
  desk.add(lamp);

  // Ceramic Mug on desk
  const mug = new THREE.Group();
  mug.position.set(0.46, 0.80, 0.10);
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.12, 12), toonMat(0xf4ead5));
  mugBody.position.y = 0.06;
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 12, Math.PI), toonMat(0xf4ead5));
  mugHandle.rotation.z = -Math.PI / 2;
  mugHandle.position.set(0.055, 0.06, 0);
  mug.add(mugBody, mugHandle);
  desk.add(mug);

  // Notepad on desk
  const notepad = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.36), toonMat(0xfff5b8));
  notepad.position.set(0.05, 0.81, 0.08);
  notepad.rotation.y = 0.12;
  desk.add(notepad);

  addOutline(desk, 0.012);
  group.add(desk);

  // Potted office fern
  const plant = createPottedPlant(1.1);
  plant.position.set(2.45, 0, -1.55);
  group.add(plant);

  // Glowing Yellow Lightbulb Prop (held by Carl Rogers in 3.0s – 7.2s)
  const lightbulb = new THREE.Group();
  const bulbGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 16, 14),
    toonMat(0xffe44d, { emissive: 0xffb700, emissiveIntensity: 0.72 })
  );
  bulbGlass.position.y = 0.13;
  const bulbNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.045, 0.07, 12),
    toonMat(0xffe44d, { emissive: 0xffb700, emissiveIntensity: 0.65 })
  );
  bulbNeck.position.y = 0.055;
  const screwBase = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.065, 12), brassMat);
  screwBase.position.y = 0.0;
  lightbulb.add(bulbGlass, bulbNeck, screwBase);

  // Radiating 3D cel rays around bulb
  const raysGroup = new THREE.Group();
  raysGroup.position.y = 0.14;
  const rayMat = toonMat(0xfff078, { emissive: 0xffbb00, emissiveIntensity: 0.8 });
  for (let i = 0; i < 7; i++) {
    const ang = -Math.PI * 0.2 + (i / 6) * Math.PI * 1.4;
    const ray = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.055, 4, 6), rayMat);
    ray.position.set(Math.cos(ang) * 0.17, Math.sin(ang) * 0.17, 0);
    ray.rotation.z = ang - Math.PI / 2;
    raysGroup.add(ray);
  }
  lightbulb.add(raysGroup);
  addOutline(lightbulb, 0.009);
  group.add(lightbulb);

  // Fountain Pen Prop (held by Carl Rogers in 7.2s – 11.5s)
  const penProp = new THREE.Group();
  const penBody = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.17, 8), toonMat(0x1f2d42));
  const penTip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.032, 8), brassMat);
  penTip.rotation.x = Math.PI;
  penTip.position.y = -0.10;
  penProp.add(penBody, penTip);
  addOutline(penProp, 0.006);
  group.add(penProp);

  // -------------------------------------------------------------------------
  // Mechanical Wooden Easel (23.3s – 30.2s): Hinged FIGHT->ACCEPT sign,
  // 3 interlocking spinning brass gears, and rising 3D CHANGE arrow!
  // -------------------------------------------------------------------------
  const easel = new THREE.Group();
  easel.position.set(0.95, 0, -0.78);
  easel.rotation.y = -0.24;

  const easelWood = toonMat(0x825330);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.92, 0.075), easelWood);
    leg.position.set(s * 0.44, 0.94, 0);
    leg.rotation.z = s * 0.07;
    leg.rotation.x = -0.08;
    leg.castShadow = true;
    easel.add(leg);
  }
  const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.88, 0.075), easelWood);
  backLeg.position.set(0, 0.90, -0.44);
  backLeg.rotation.x = 0.24;
  easel.add(backLeg);

  const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.16), easelWood);
  ledge.position.set(0, 0.94, 0.08);
  easel.add(ledge);

  const backboard = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.86, 0.06), toonMat(0x5c3920));
  backboard.position.set(0, 1.40, -0.02);
  backboard.castShadow = true;
  addCreaseLines(backboard);
  easel.add(backboard);

  // Fixed upper sub-plate & hinged flip leaf
  const fightTex = makeSignTexture({
    text: 'FIGHT',
    bg: '#e05347',
    border: '#1c202b',
    fg: '#fff8ec',
  });
  const acceptTex = makeSignTexture({
    text: 'ACCEPT',
    bg: '#3da35d',
    border: '#1c202b',
    fg: '#fffdf5',
  });

  // Static backing plate behind flip card shows ACCEPT top or brass housing
  const brassBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.92, 12), brassMat);
  brassBar.rotation.z = Math.PI / 2;
  brassBar.position.set(0, 1.38, 0.06);
  easel.add(brassBar);

  // Flip sign leaf: front (+Z) shows FIGHT; back (-Z, pre-rotated PI around X) shows ACCEPT upright when flipped PI!
  const flipPivot = new THREE.Group();
  flipPivot.position.set(0, 1.38, 0.06);

  const flipCore = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.042), toonMat(0xf4ead5));
  flipCore.castShadow = true;
  flipPivot.add(flipCore);

  const fightFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.42),
    new THREE.MeshBasicMaterial({ map: fightTex })
  );
  fightFace.userData.noOutline = true;
  fightFace.position.z = 0.023;
  flipPivot.add(fightFace);

  const acceptFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.42),
    new THREE.MeshBasicMaterial({ map: acceptTex })
  );
  acceptFace.userData.noOutline = true;
  acceptFace.position.z = -0.023;
  acceptFace.rotation.x = Math.PI; // When flipPivot.rotation.x == Math.PI, total X rotation is 2*PI (upright facing camera!)
  flipPivot.add(acceptFace);

  easel.add(flipPivot);

  // Interlocking Brass Gears mounted visibly on right/top of mechanism frame
  const gear1 = new THREE.Mesh(createGearGeometry(12, 0.25, 0.19, 0.055, 0.055), brassMat);
  gear1.position.set(0.52, 1.38, -0.04);

  const gear2 = new THREE.Mesh(createGearGeometry(9, 0.19, 0.14, 0.045, 0.055), brassMat);
  gear2.position.set(0.32, 1.72, -0.04);

  const gear3 = new THREE.Mesh(createGearGeometry(14, 0.28, 0.22, 0.06, 0.055), brassMat);
  gear3.position.set(-0.08, 1.84, -0.05);

  easel.add(gear1, gear2, gear3);

  // Rising Bold 3D CHANGE Arrow driven upward by the gears!
  const changeArrow = new THREE.Group();
  changeArrow.position.set(-0.08, 1.68, -0.10);

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(-0.18, 0.0);
  arrowShape.lineTo(0.18, 0.0);
  arrowShape.lineTo(0.18, 0.42);
  arrowShape.lineTo(0.34, 0.42);
  arrowShape.lineTo(0.0, 0.76);
  arrowShape.lineTo(-0.34, 0.42);
  arrowShape.lineTo(-0.18, 0.42);
  arrowShape.closePath();

  const arrowMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(arrowShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    }),
    toonMat(0xffc93c, { emissive: 0x664400, emissiveIntensity: 0.3 })
  );
  arrowMesh.position.z = -0.037;
  arrowMesh.castShadow = true;
  changeArrow.add(arrowMesh);

  // Bold "CHANGE" badge plate on arrow shaft
  const changeBadgeTex = makeSignTexture({
    text: 'CHANGE',
    bg: '#1c2432',
    border: '#ffd43b',
    fg: '#ffd43b',
    width: 512,
    height: 160,
  });
  const changeBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.18, 0.095),
    [
      toonMat(0x1c2432),
      toonMat(0x1c2432),
      toonMat(0x1c2432),
      toonMat(0x1c2432),
      new THREE.MeshBasicMaterial({ map: changeBadgeTex }),
      toonMat(0x1c2432),
    ]
  );
  changeBadge.position.set(0, 0.25, 0.015);
  changeArrow.add(changeBadge);

  easel.add(changeArrow);
  addOutline(easel, 0.013);
  group.add(easel);

  return {
    group,
    desk,
    notepad,
    lightbulb,
    raysGroup,
    penProp,
    easel,
    flipPivot,
    gears: [gear1, gear2, gear3],
    changeArrow,
  };
}

// ---------------------------------------------------------------------------
// SET 3: Living Room + Tug-of-War + Battery + Sunlit Doorway (11.5s – 23.3s)
// ---------------------------------------------------------------------------
export function buildLivingRoomSet() {
  const group = new THREE.Group();

  const floorTex = makeHardwoodTexture(4, 4, 'warm');
  const wallTex = makeWallPanelingTexture({
    upper: '#efe6d5',
    stripe: '#e5dac6',
    wainscot: '#9e7552',
    panelInner: '#8c6443',
    baseboard: '#69472c',
    repeatX: 4,
  });
  const rugTex = makeWovenRugTexture({
    bg: '#4b6b78',
    border: '#d67856',
    accent: '#f2d08a',
    dark: '#273b44',
  });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.0), toonMat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  group.add(floor);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.02, 2.5), toonMat(0xffffff, { map: rugTex }));
  rug.position.set(-0.35, 0.011, -0.55);
  rug.receiveShadow = true;
  group.add(rug);

  const wallMat = toonMat(0xffffff, { map: wallTex });

  // Back wall split around doorway opening at x in [0.45, 1.55], y in [0, 2.28]
  const bwLeft = new THREE.Mesh(new THREE.PlaneGeometry(4.75, 4.2), wallMat);
  bwLeft.position.set(-1.925, 2.1, -2.65);
  bwLeft.receiveShadow = true;
  bwLeft.userData.noOutline = true;
  group.add(bwLeft);

  const bwRight = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 4.2), wallMat);
  bwRight.position.set(2.925, 2.1, -2.65);
  bwRight.receiveShadow = true;
  bwRight.userData.noOutline = true;
  group.add(bwRight);

  const bwTop = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.92), wallMat);
  bwTop.position.set(1.0, 3.24, -2.65);
  bwTop.userData.noOutline = true;
  group.add(bwTop);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 4.2), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.4, 2.1, 0);
  leftWall.userData.noOutline = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(8.0, 4.2), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.6, 2.1, 0);
  rightWall.userData.noOutline = true;
  group.add(rightWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.0), toonMat(0xf6efe3));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.2, 0);
  ceiling.userData.noOutline = true;
  group.add(ceiling);

  // Doorway Frame + Swinging Wooden Door + Sunlit Path Exterior Beyond!
  const frameMat = toonMat(0x6e472a);
  const doorFrame = new THREE.Group();
  doorFrame.position.set(1.0, 0, -2.63);
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.34, 0.14), frameMat);
  jambL.position.set(-0.58, 1.17, 0);
  const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.34, 0.14), frameMat);
  jambR.position.set(0.58, 1.17, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.13, 0.16), frameMat);
  lintel.position.set(0, 2.34, 0);
  doorFrame.add(jambL, jambR, lintel);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.53, 0, 0);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.06, 2.26, 0.07), toonMat(0x9a643a));
  doorLeaf.position.set(0.53, 1.13, 0);
  doorLeaf.castShadow = true;
  addCreaseLines(doorLeaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), toonMat(0xf0c75e));
  knob.position.set(0.92, 1.06, 0.055);
  doorPivot.add(doorLeaf, knob);
  doorFrame.add(doorPivot);
  addOutline(doorFrame, 0.013);
  group.add(doorFrame);

  // Sunlit Garden Path vista visible right outside the open doorway (z = -2.7 to -9.5)
  const extGroup = new THREE.Group();
  const extGrass = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 7.5),
    toonMat(0xffffff, { map: makeGrassTexture(3, 3) })
  );
  extGrass.rotation.x = -Math.PI / 2;
  extGrass.position.set(1.0, -0.005, -6.2);
  extGrass.userData.noOutline = true;
  extGroup.add(extGrass);

  const extPath = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.02, 7.0), toonMat(0xe8cfa2));
  extPath.position.set(1.0, 0.005, -6.1);
  extPath.userData.noOutline = true;
  extGroup.add(extPath);

  const extSky = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 5.2),
    new THREE.MeshBasicMaterial({ color: 0xffeeb5 })
  );
  extSky.position.set(1.0, 2.3, -9.2);
  extSky.userData.noOutline = true;
  extGroup.add(extSky);

  for (const s of [-1, 1]) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), toonMat(0x52ad49));
    bush.position.set(1.0 + s * 1.15, 0.42, -4.6);
    addOutline(bush, 0.014);
    extGroup.add(bush);
  }

  // Warm sun-spill floor glow when door swings open
  const doorSunBeam = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 2.6),
    new THREE.MeshBasicMaterial({
      color: 0xffe896,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    })
  );
  doorSunBeam.rotation.x = -Math.PI / 2;
  doorSunBeam.position.set(1.0, 0.025, -1.35);
  doorSunBeam.userData.noOutline = true;
  group.add(extGroup, doorSunBeam);

  // Cozy Living Room Couch (left-center back)
  const couch = new THREE.Group();
  couch.position.set(-1.35, 0, -2.02);
  const sofaMat = toonMat(0x3f6a8a);
  const cushionMat = toonMat(0xe68a5c);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.34, 0.82), sofaMat);
  base.position.y = 0.27;
  base.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 0.22), sofaMat);
  back.position.set(0, 0.66, -0.30);
  back.castShadow = true;
  couch.add(base, back);
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.82), sofaMat);
    arm.position.set(s * 0.92, 0.44, 0);
    couch.add(arm);

    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.14), cushionMat);
    pillow.position.set(s * 0.62, 0.58, -0.12);
    pillow.rotation.z = s * 0.18;
    pillow.rotation.y = s * -0.22;
    couch.add(pillow);
  }
  addOutline(couch, 0.013);
  group.add(couch);

  // Floor Lamp & Wall Art & Potted Plant
  const floorLamp = new THREE.Group();
  floorLamp.position.set(-2.65, 0, -2.0);
  const flBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 14), toonMat(0xc89b3c));
  const flPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 10), toonMat(0xc89b3c));
  flPole.position.y = 0.85;
  const flShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.30, 0.36, 14),
    toonMat(0xfff0c2, { emissive: 0x553d0a, emissiveIntensity: 0.38 })
  );
  flShade.position.y = 1.72;
  floorLamp.add(flBase, flPole, flShade);
  addOutline(floorLamp, 0.012);
  group.add(floorLamp);

  const art1 = createFramedArt(makeWallArtTexture(0), 0.72, 0.88, 0x69472c);
  art1.position.set(-1.75, 2.02, -2.60);
  const art2 = createFramedArt(makeWallArtTexture(1), 0.62, 0.78, 0x69472c);
  art2.position.set(-0.78, 2.02, -2.60);
  group.add(art1, art2);

  const plant = createPottedPlant(1.1);
  plant.position.set(2.35, 0, -2.05);
  group.add(plant);

  // Muddy Floor Patch around hero's feet (x = -0.68, z = 0.15)
  const mudGroup = new THREE.Group();
  mudGroup.position.set(-0.68, 0.024, 0.15);
  const mudDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.15),
    new THREE.MeshBasicMaterial({
      map: makeSplatterTexture('mud'),
      transparent: true,
      depthWrite: false,
    })
  );
  mudDisc.rotation.x = -Math.PI / 2;
  mudDisc.userData.noOutline = true;
  mudGroup.add(mudDisc);

  // 3D mud lumps hugging the sinking sneakers
  const mudMat = toonMat(0x543822);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const lump = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), mudMat);
    lump.scale.set(1.3, 0.55, 1.1);
    lump.position.set(Math.cos(a) * 0.25, 0.02, Math.sin(a) * 0.22);
    addOutline(lump, 0.009);
    mudGroup.add(lump);
  }
  group.add(mudGroup);

  // Tug-of-War Braided Rope
  const ropeGroup = new THREE.Group();
  const ropeGeo = new THREE.CylinderGeometry(0.026, 0.026, 1.18, 10);
  ropeGeo.rotateZ(Math.PI / 2);
  const ropeMesh = new THREE.Mesh(ropeGeo, toonMat(0xc89d66));
  ropeMesh.castShadow = true;
  ropeGroup.add(ropeMesh);
  for (const s of [-1, 1]) {
    const knot = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.016, 6, 10), toonMat(0xb88b54));
    knot.position.x = s * 0.50;
    ropeGroup.add(knot);
  }
  addOutline(ropeGroup, 0.008);
  group.add(ropeGroup);

  // 3D Draining Battery Bar above character's head
  const battery = new THREE.Group();
  const casing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.10), toonMat(0x1e2430));
  addOutline(casing, 0.012);
  battery.add(casing);

  const terminal = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.08), toonMat(0xd4dce8));
  terminal.position.x = 0.365;
  addOutline(terminal, 0.009);
  battery.add(terminal);

  const barColors = [0xff3b30, 0xff9500, 0xffcc00, 0x34c759];
  const batteryBars = [];
  for (let i = 0; i < 4; i++) {
    const barMat = toonMat(barColors[i], { emissive: barColors[i], emissiveIntensity: 0.35 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.17, 0.115), barMat);
    bar.userData.noOutline = true;
    bar.position.set(-0.21 + i * 0.14, 0, 0.008);
    battery.add(bar);
    batteryBars.push({ mesh: bar, mat: barMat, baseColor: barColors[i] });
  }

  // Flashing red "0%" plate when drained
  const zeroTex = makeSignTexture({
    text: '0%',
    bg: '#d92b2b',
    border: '#ffccd0',
    fg: '#ffffff',
    width: 256,
    height: 128,
  });
  const zeroPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.19),
    new THREE.MeshBasicMaterial({ map: zeroTex })
  );
  zeroPlate.userData.noOutline = true;
  zeroPlate.position.z = 0.06;
  zeroPlate.visible = false;
  battery.add(zeroPlate);
  group.add(battery);

  return {
    group,
    mudGroup,
    ropeGroup,
    battery,
    batteryBars,
    zeroPlate,
    doorPivot,
    doorSunBeam,
  };
}

// ---------------------------------------------------------------------------
// SET 4: Bright Workshop Table (30.2s – 35.2s)
// ---------------------------------------------------------------------------
export function buildWorkshopSet() {
  const group = new THREE.Group();

  const floorTex = makeHardwoodTexture(4, 4, 'warm');
  const stuccoTex = makeBrickStuccoTexture('stucco', 3, 2);
  const brickTex = makeBrickStuccoTexture('brick', 3, 2);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.0), toonMat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.noOutline = true;
  group.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 4.0),
    toonMat(0xffffff, { map: stuccoTex })
  );
  backWall.position.set(0, 2.0, -2.15);
  backWall.receiveShadow = true;
  backWall.userData.noOutline = true;
  group.add(backWall);

  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.20, 0.06), toonMat(0x7c5233));
  baseboard.position.set(0, 0.10, -2.12);
  group.add(baseboard);

  const leftWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 4.0),
    toonMat(0xffffff, { map: brickTex })
  );
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-2.65, 2.0, 0);
  leftWall.userData.noOutline = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 4.0),
    toonMat(0xffffff, { map: stuccoTex })
  );
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(2.65, 2.0, 0);
  rightWall.userData.noOutline = true;
  group.add(rightWall);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 7.0), toonMat(0xf8f1e5));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.0, 0);
  ceiling.userData.noOutline = true;
  group.add(ceiling);

  // Bright Sunlit Studio Window on back-right wall
  const win = createSunlitWindow(1.45, 1.52, 0xf6efe2);
  win.position.set(1.22, 1.92, -2.10);
  group.add(win);

  // Wooden Wall Shelf + Jars & Books on back-left wall
  const wallShelf = new THREE.Group();
  wallShelf.position.set(-1.05, 1.85, -1.96);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.30), toonMat(0x9a673e));
  wallShelf.add(plank);
  const jarColors = [0xe07a5f, 0x3d84a8, 0xf2cc8f, 0x52a868];
  jarColors.forEach((col, i) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.18, 10), toonMat(col));
    jar.position.set(-0.44 + i * 0.24, 0.12, 0);
    wallShelf.add(jar);
  });
  addOutline(wallShelf, 0.011);
  group.add(wallShelf);

  const plant = createPottedPlant(1.05);
  plant.position.set(-1.95, 0, -1.65);
  group.add(plant);

  // Butcher-Block Workshop Table (hero stands behind it at z = -0.78 facing +Z)
  const table = new THREE.Group();
  table.position.set(0, 0, -0.22);
  const tableWood = makeHardwoodTexture(2, 2, 'warm');
  const tabletop = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 0.08, 0.92),
    toonMat(0xffffff, { map: tableWood })
  );
  tabletop.position.y = 0.78;
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  addCreaseLines(tabletop);
  table.add(tabletop);

  const legMat = toonMat(0x2f3b4c);
  for (const lx of [-0.78, 0.78]) {
    for (const lz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.76, 0.075), legMat);
      leg.position.set(lx, 0.38, lz);
      table.add(leg);
    }
  }
  // Pen holder cup on table left
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.14, 12), toonMat(0x3a6e8c));
  cup.position.set(-0.56, 0.89, 0.12);
  table.add(cup);
  for (let p = 0; p < 3; p++) {
    const marker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.19, 8),
      toonMat([0xe76f51, 0x2a9d8f, 0xe9c46a][p])
    );
    marker.position.set(-0.56 + (p - 1) * 0.02, 0.96, 0.12);
    marker.rotation.z = (p - 1) * 0.18;
    table.add(marker);
  }
  addOutline(table, 0.012);
  group.add(table);

  // Sketchpad on table (y = 0.83)
  const sketchInitTex = makeSketchpadTexture('initial');
  const sketchImprovedTex = makeSketchpadTexture('improved');

  const sketchpadBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.026, 0.44), toonMat(0x2c3442));
  sketchpadBase.position.set(0.02, 0.833, -0.02);
  addOutline(sketchpadBase, 0.01);
  group.add(sketchpadBase);

  const pageInitial = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.40),
    new THREE.MeshBasicMaterial({ map: sketchInitTex })
  );
  pageInitial.rotation.x = -Math.PI / 2;
  pageInitial.position.set(0.02, 0.848, -0.02);
  pageInitial.userData.noOutline = true;
  group.add(pageInitial);

  const pageImproved = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.40),
    new THREE.MeshBasicMaterial({ map: sketchImprovedTex, transparent: true, opacity: 0 })
  );
  pageImproved.rotation.x = -Math.PI / 2;
  pageImproved.position.set(0.02, 0.85, -0.02);
  pageImproved.userData.noOutline = true;
  group.add(pageImproved);

  // Coffee Spill Puddle on top of sketchpad
  const coffeeSpill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.42),
    new THREE.MeshBasicMaterial({
      map: makeSplatterTexture('coffee'),
      transparent: true,
      depthWrite: false,
    })
  );
  coffeeSpill.rotation.x = -Math.PI / 2;
  coffeeSpill.position.set(0.10, 0.853, 0.01);
  coffeeSpill.scale.setScalar(0.001);
  coffeeSpill.userData.noOutline = true;
  group.add(coffeeSpill);

  // Tipping Coffee Mug Pivot
  const mugPivot = new THREE.Group();
  mugPivot.position.set(0.38, 0.82, 0.02);
  const mugMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.135, 14), toonMat(0xd9534f));
  mugMesh.position.y = 0.068;
  const mugCoffee = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.02, 12), toonMat(0x4b2812));
  mugCoffee.position.y = 0.128;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 8, 12, Math.PI), toonMat(0xd9534f));
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.062, 0.068, 0);
  mugPivot.add(mugMesh, mugCoffee, handle);
  addOutline(mugPivot, 0.01);
  group.add(mugPivot);

  // Yellow 3D Sponge Prop
  const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.095), toonMat(0xffd43b));
  const scrubber = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.018, 0.097), toonMat(0x2d8a4e));
  scrubber.position.y = 0.032;
  sponge.add(scrubber);
  addOutline(sponge, 0.008);
  sponge.visible = false;
  group.add(sponge);

  // Fresh Blue Sketch Pen Prop
  const sketchPen = new THREE.Group();
  const penShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), toonMat(0x1f6feb));
  const penCone = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.032, 8), toonMat(0xf4c465));
  penCone.rotation.x = Math.PI;
  penCone.position.y = -0.105;
  sketchPen.add(penShaft, penCone);
  addOutline(sketchPen, 0.006);
  sketchPen.visible = false;
  group.add(sketchPen);

  return {
    group,
    pageInitial,
    pageImproved,
    coffeeSpill,
    mugPivot,
    sponge,
    sketchPen,
  };
}

// ---------------------------------------------------------------------------
// SET 5: Sunny Garden Path (35.2s – 42.0s)
// ---------------------------------------------------------------------------
export function buildGardenSet() {
  const group = new THREE.Group();

  const grassTex = makeGrassTexture(7, 12);
  const woodTex = makeHardwoodTexture(2, 2, 'warm');

  // Rich Sunlit Meadow Ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 32),
    toonMat(0xffffff, { map: grassTex })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -10);
  ground.receiveShadow = true;
  ground.userData.noOutline = true;
  group.add(ground);

  // Warm Flagstone / Gravel Jogging Path down center (x = 0)
  const pathMain = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.028, 30), toonMat(0xe7cda3));
  pathMain.position.set(0, 0.014, -10);
  pathMain.receiveShadow = true;
  group.add(pathMain);

  // Curb edging stones along both sides of path
  const curbMat = toonMat(0xc7b292);
  for (const s of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 30), curbMat);
    curb.position.set(s * 0.90, 0.028, -10);
    curb.receiveShadow = true;
    addOutline(curb, 0.01);
    group.add(curb);
  }

  // Painted White START Line across path at z = 0.25
  const startStripe = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.034, 0.26),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  startStripe.position.set(0, 0.018, 0.25);
  startStripe.userData.noOutline = true;
  group.add(startStripe);

  const startTex = makeSignTexture({
    text: 'START',
    bg: '#ffffff',
    border: '#2d3748',
    fg: '#1b2230',
    width: 512,
    height: 160,
  });
  const startMat = new THREE.MeshBasicMaterial({ map: startTex });
  const startDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.42), startMat);
  startDecal.rotation.x = -Math.PI / 2;
  startDecal.position.set(0, 0.036, 0.72);
  startDecal.userData.noOutline = true;
  group.add(startDecal);

  // 260 Instanced 3D Cel-Shaded Grass Tufts flanking the path
  const tufts = createGrassTufts({
    count: 260,
    seed: 912,
    samplePosition(rng) {
      const side = rng() > 0.5 ? 1 : -1;
      const x = side * (1.08 + rng() * 3.8);
      const z = 2.8 - rng() * 23.0;
      return [x, 0, z];
    },
  });
  group.add(tufts);

  // Rustic Wooden Plank Fences along left (x = -2.25) & right (x = 2.25)
  const fenceMat = toonMat(0xffffff, { map: woodTex });
  for (const s of [-1, 1]) {
    const fenceSide = new THREE.Group();
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 25), fenceMat);
    railTop.position.set(s * 2.32, 0.78, -9.5);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 25), fenceMat);
    railBot.position.set(s * 2.32, 0.36, -9.5);
    fenceSide.add(railTop, railBot);

    for (let z = 2.5; z >= -21.5; z -= 0.52) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 0.34), fenceMat);
      plank.position.set(s * 2.28, 0.525, z);
      plank.castShadow = true;
      plank.receiveShadow = true;
      fenceSide.add(plank);
    }
    addOutline(fenceSide, 0.011);
    group.add(fenceSide);
  }

  // Flowering Bushes along the fence & path border
  const bushLeaf1 = toonMat(0x439c43);
  const bushLeaf2 = toonMat(0x5bbd54);
  const flowerMats = [
    toonMat(0xff6b8b, { emissive: 0x44101d, emissiveIntensity: 0.25 }),
    toonMat(0xffd43b, { emissive: 0x443000, emissiveIntensity: 0.25 }),
    toonMat(0xff965a, { emissive: 0x441c05, emissiveIntensity: 0.25 }),
  ];

  for (let i = 0; i < 16; i++) {
    const s = i % 2 === 0 ? -1 : 1;
    const bz = 1.6 - i * 1.35;
    const bx = s * (1.58 + (i % 3) * 0.16);

    const bush = new THREE.Group();
    bush.position.set(bx, 0, bz);
    const mainBall = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bushLeaf1);
    mainBall.position.y = 0.32;
    mainBall.castShadow = true;
    const subBall = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), bushLeaf2);
    subBall.position.set(s * -0.18, 0.25, 0.22);
    bush.add(mainBall, subBall);

    // Colorful 3D blossoms
    for (let f = 0; f < 5; f++) {
      const fa = (f / 5) * Math.PI * 1.4 - 0.5;
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 8, 8),
        flowerMats[(i + f) % flowerMats.length]
      );
      fl.position.set(
        Math.cos(fa) * 0.36 * -s,
        0.34 + (f % 2) * 0.14,
        Math.sin(fa) * 0.34
      );
      bush.add(fl);
    }
    addOutline(bush, 0.012);
    group.add(bush);
  }

  // Background Rolling Green Hills, Stylized Cel Trees & Warm Sky Backdrop with 3D Clouds
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 20),
    new THREE.MeshBasicMaterial({ color: 0x9bd7ff })
  );
  skyPlane.position.set(0, 7.5, -24.5);
  skyPlane.userData.noOutline = true;
  group.add(skyPlane);

  const sunGlow = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
  );
  sunGlow.position.set(2.8, 6.2, -24.2);
  sunGlow.userData.noOutline = true;
  group.add(sunGlow);

  // Rolling hills closing off horizon cleanly
  const hillL = new THREE.Mesh(new THREE.SphereGeometry(7.2, 18, 14), toonMat(0x58b54f));
  hillL.scale.set(1.3, 0.55, 0.8);
  hillL.position.set(-4.5, -0.6, -22.5);
  const hillR = new THREE.Mesh(new THREE.SphereGeometry(7.8, 18, 14), toonMat(0x4ca344));
  hillR.scale.set(1.35, 0.58, 0.8);
  hillR.position.set(4.8, -0.5, -23.0);
  addOutline(hillL, 0.025);
  addOutline(hillR, 0.025);
  group.add(hillL, hillR);

  // Stylized background trees flanking garden
  for (let tIdx = 0; tIdx < 12; tIdx++) {
    const s = tIdx % 2 === 0 ? -1 : 1;
    const tz = -1.5 - tIdx * 1.85;
    const tx = s * (3.2 + (tIdx % 3) * 0.75);
    const tree = new THREE.Group();
    tree.position.set(tx, 0, tz);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.5, 10), toonMat(0x7a4e2d));
    trunk.position.y = 0.75;
    const canopy1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), bushLeaf1);
    canopy1.position.y = 1.95;
    const canopy2 = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 10), bushLeaf2);
    canopy2.position.set(s * -0.35, 2.45, 0.15);
    tree.add(trunk, canopy1, canopy2);
    addOutline(tree, 0.018);
    group.add(tree);
  }

  // Fluffy 3D Cel-Shaded Clouds in upper sky
  const cloudMat = toonMat(0xffffff, { emissive: 0xdbeeff, emissiveIntensity: 0.25 });
  for (const [cx, cy, cz, cs] of [
    [-3.2, 5.8, -19.5, 1.0],
    [3.4, 6.5, -20.5, 1.15],
    [-0.4, 7.2, -21.5, 0.9],
  ]) {
    const cl = new THREE.Group();
    cl.position.set(cx, cy, cz);
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 10), cloudMat);
    p2.position.set(-0.62, -0.12, 0.05);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 10), cloudMat);
    p3.position.set(0.62, -0.10, 0.05);
    cl.add(p1, p2, p3);
    cl.scale.setScalar(cs);
    addOutline(cl, 0.02);
    group.add(cl);
  }

  // Glowing Overhead String Lights draped across tall wooden poles!
  const poleMat = toonMat(0x6e4526);
  const wireMat = toonMat(0x222733);
  const bulbMat = toonMat(0xffe875, { emissive: 0xffb700, emissiveIntensity: 0.85 });

  const spanZs = [0.5, -3.5, -7.5, -11.5, -15.5];
  for (const sz of spanZs) {
    for (const s of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.25, 8), poleMat);
      pole.position.set(s * 2.18, 1.625, sz);
      addOutline(pole, 0.01);
      group.add(pole);
    }

    // Catenary string + 7 glowing warm bulbs across the path
    const pts = [];
    const bulbsCount = 7;
    for (let b = 0; b <= bulbsCount + 1; b++) {
      const u = b / (bulbsCount + 1);
      const bx = -2.18 + u * 4.36;
      const sag = Math.sin(u * Math.PI) * 0.34;
      const by = 3.12 - sag;
      const bz = sz - Math.sin(u * Math.PI) * 0.25;
      pts.push(new THREE.Vector3(bx, by, bz));

      if (b >= 1 && b <= bulbsCount) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), bulbMat);
        bulb.position.set(bx, by - 0.06, bz);
        addOutline(bulb, 0.008);
        group.add(bulb);
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.014, 6, false), wireMat);
    cable.userData.noOutline = true;
    group.add(cable);
  }

  // Wooden CHANGE Signpost beside the path at (x = 0.78, z = -3.65)
  const signpost = new THREE.Group();
  signpost.position.set(0.78, 0, -3.65);
  signpost.rotation.y = -0.18;

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 1.68, 10), poleMat);
  post.position.y = 0.84;
  post.castShadow = true;
  signpost.add(post);

  const signTex = makeSignTexture({
    text: 'CHANGE',
    bg: '#ffd43b',
    border: '#1c222e',
    fg: '#181e29',
    width: 512,
    height: 192,
  });
  const boardSide = toonMat(0xe0a82e);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.28, 0.065), [
    boardSide,
    boardSide,
    boardSide,
    boardSide,
    new THREE.MeshBasicMaterial({ map: signTex }),
    boardSide,
  ]);
  board.position.set(-0.14, 1.38, 0.055);
  board.castShadow = true;
  signpost.add(board);

  // Pointed directional arrow tip pointing down the garden path
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.20, 4), boardSide);
  tip.rotation.z = Math.PI / 2;
  tip.rotation.x = Math.PI / 4;
  tip.position.set(-0.58, 1.38, 0.055);
  signpost.add(tip);

  addOutline(signpost, 0.013);
  group.add(signpost);

  return {
    group,
    signpost,
  };
}
