import * as THREE from 'three';
import { toonMat, addOutline } from './toon.js';
import { makeTweedTexture, makeDenimTexture, makeBrassTexture } from './textures.js';

// ---------------------------------------------------------------------------
// Deterministic Easing & Math Utilities
// ---------------------------------------------------------------------------
export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function remap(t, t0, t1) {
  if (t1 === t0) return 0;
  return clamp01((t - t0) / (t1 - t0));
}

export function lerp(a, b, u) {
  return a + (b - a) * u;
}

export function easeInOutCubic(x) {
  const u = clamp01(x);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function easeOutCubic(x) {
  const u = clamp01(x);
  return 1 - Math.pow(1 - u, 3);
}

export function easeOutBack(x, overshoot = 1.70158) {
  const u = clamp01(x);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + overshoot * Math.pow(u - 1, 2);
}

let cachedTweed = null;
let cachedDenimMain = null;
let cachedDenimClone = null;
let cachedBrass = null;

function ensureSharedCharTextures() {
  if (!cachedTweed) cachedTweed = makeTweedTexture();
  if (!cachedDenimMain) cachedDenimMain = makeDenimTexture('#315b86');
  if (!cachedDenimClone) cachedDenimClone = makeDenimTexture('#235484');
  if (!cachedBrass) cachedBrass = makeBrassTexture();
}

/**
 * Builds a sculpted multi-part 3D cel-shaded character rig.
 * @param {'main' | 'clone' | 'rogers'} variant
 */
export function createCharacter(variant = 'main') {
  ensureSharedCharTextures();

  const isRogers = variant === 'rogers';
  const isClone = variant === 'clone';

  const palette = isClone
    ? {
        skin: 0x8fd2ff,
        hair: 0x1f568a,
        shirt: 0x3b86c9,
        collar: 0xb6e3ff,
        underShirt: 0xd6f0ff,
        pantsMap: cachedDenimClone,
        pantsColor: 0x7bc2ff,
        cuff: 0x9cd6ff,
        shoeMain: 0x255a8c,
        shoeSole: 0xdaf2ff,
        brow: 0x153b61,
        mouth: 0x153b61,
      }
    : isRogers
    ? {
        skin: 0xf4c4a2,
        hair: 0xd8dde6,
        shirt: 0xffffff, // tinted via tweed map
        collar: 0xf7efe0,
        underShirt: 0xfaf3e6,
        tie: 0x8e352e,
        pantsMap: null,
        pantsColor: 0x4b433c,
        cuff: 0x3e3731,
        shoeMain: 0x3b2416,
        shoeSole: 0x22150d,
        brow: 0x9aa2b0,
        mouth: 0x5c2b29,
      }
    : {
        skin: 0xf6c39e,
        hair: 0x3a2518,
        shirt: 0xe26548,
        collar: 0xf7ede0,
        underShirt: 0xf7ede0,
        pantsMap: cachedDenimMain,
        pantsColor: 0xffffff,
        cuff: 0x7ba5cc,
        shoeMain: 0x2c4a6e,
        shoeSole: 0xf7f5ef,
        brow: 0x291a11,
        mouth: 0x4f1f1d,
      };

  const skinMat = toonMat(palette.skin);
  const hairMat = toonMat(palette.hair);
  const shirtMat = isRogers
    ? toonMat(0xffffff, { map: cachedTweed })
    : toonMat(palette.shirt);
  const collarMat = toonMat(palette.collar);
  const pantsMat = palette.pantsMap
    ? toonMat(palette.pantsColor, { map: palette.pantsMap })
    : toonMat(palette.pantsColor);
  const cuffMat = toonMat(palette.cuff);
  const shoeMainMat = toonMat(palette.shoeMain);
  const shoeSoleMat = toonMat(palette.shoeSole);
  const darkFeatureMat = toonMat(0x181c26);
  const browMat = toonMat(palette.brow);
  const mouthMat = toonMat(palette.mouth);
  const whiteMat = toonMat(0xffffff);

  const root = new THREE.Group();
  const bodyScale = new THREE.Group(); // Squash & stretch node anchored at feet (y=0)
  root.add(bodyScale);

  // Pelvis / Hips pivot (standing hip height ~ 0.80m)
  const hips = new THREE.Group();
  hips.position.set(0, 0.80, 0);
  bodyScale.add(hips);

  // Pelvis base
  const pelvisGeo = new THREE.CapsuleGeometry(isRogers ? 0.175 : 0.16, 0.08, 6, 14);
  pelvisGeo.rotateZ(Math.PI / 2);
  const pelvisMesh = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  hips.add(pelvisMesh);

  // Spine / Torso pivot
  const spine = new THREE.Group();
  spine.position.set(0, 0.06, 0);
  hips.add(spine);

  // Sculpted LatheGeometry torso (collared t-shirt or tweed jacket)
  const torsoPts = isRogers
    ? [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.195, 0.03),
        new THREE.Vector2(0.21, 0.22),
        new THREE.Vector2(0.225, 0.42),
        new THREE.Vector2(0.185, 0.52),
        new THREE.Vector2(0.09, 0.55),
        new THREE.Vector2(0.0, 0.55),
      ]
    : [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.168, 0.03),
        new THREE.Vector2(0.182, 0.24),
        new THREE.Vector2(0.205, 0.44),
        new THREE.Vector2(0.17, 0.53),
        new THREE.Vector2(0.085, 0.56),
        new THREE.Vector2(0.0, 0.56),
      ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.scale(1.08, 1.0, 0.82);
  const torsoMesh = new THREE.Mesh(torsoGeo, shirtMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  spine.add(torsoMesh);

  // Collar & Shirt / Tweed Jacket Details
  if (isRogers) {
    // Cream dress shirt V-insert + tie + tweed lapels + buttons
    const insert = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.26, 0.05), collarMat);
    insert.position.set(0, 0.40, 0.145);
    insert.rotation.x = -0.1;
    spine.add(insert);

    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.23, 0.035), toonMat(palette.tie));
    tie.position.set(0, 0.37, 0.165);
    tie.rotation.x = -0.1;
    spine.add(tie);

    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.04), shirtMat);
      lapel.position.set(side * 0.085, 0.38, 0.16);
      lapel.rotation.z = side * -0.24;
      lapel.rotation.x = -0.08;
      spine.add(lapel);
    }

    const buttonGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10);
    buttonGeo.rotateX(Math.PI / 2);
    const btnMat = toonMat(0x3b2818);
    for (const by of [0.14, 0.23]) {
      const btn = new THREE.Mesh(buttonGeo, btnMat);
      btn.position.set(0, by, 0.175);
      spine.add(btn);
    }
  } else {
    // Collared T-shirt: rolled V-collar flaps + undershirt crew triangle + hem band
    const under = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.065, 0.08, 12), collarMat);
    under.position.set(0, 0.52, 0.04);
    spine.add(under);

    for (const side of [-1, 1]) {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.045, 0.09), collarMat);
      flap.position.set(side * 0.072, 0.525, 0.08);
      flap.rotation.z = side * -0.35;
      flap.rotation.y = side * 0.28;
      flap.rotation.x = 0.25;
      spine.add(flap);
    }
  }

  // Neck + Head Group
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.55, 0);
  spine.add(neckPivot);

  const neckMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.07, 4, 10), skinMat);
  neckMesh.position.set(0, 0.04, 0);
  neckMesh.castShadow = true;
  neckPivot.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.23, 0);
  neckPivot.add(head);

  // Sculpted Head Capsule/Sphere
  const headGeo = new THREE.CapsuleGeometry(0.185, 0.075, 10, 18);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), skinMat);
    ear.scale.set(0.55, 1.05, 0.8);
    ear.position.set(side * 0.188, -0.01, -0.01);
    ear.castShadow = true;
    head.add(ear);
  }

  // Small sculpted 3D nose
  const nose = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.024, 0.024, 4, 8),
    toonMat(isClone ? 0x73beff : 0xe9aa84)
  );
  nose.rotation.x = Math.PI / 2 - 0.25;
  nose.position.set(0, -0.015, 0.192);
  head.add(nose);

  // Eyes with glossy catchlights
  const eyesGroup = new THREE.Group();
  head.add(eyesGroup);
  for (const side of [-1, 1]) {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.068, 0.032, 0.172);
    eyesGroup.add(eyePivot);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), darkFeatureMat);
    pupil.scale.set(0.92, 1.15, 0.65);
    eyePivot.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), whiteMat);
    catchlight.userData.noOutline = true;
    catchlight.position.set(side * 0.006 + 0.004, 0.009, 0.014);
    eyePivot.add(catchlight);
  }

  // Animated Eyebrows
  const browGeo = new THREE.CapsuleGeometry(0.013, 0.048, 4, 8);
  browGeo.rotateZ(Math.PI / 2);
  const browL = new THREE.Group();
  browL.position.set(-0.07, 0.088, 0.175);
  browL.add(new THREE.Mesh(browGeo, browMat));
  head.add(browL);

  const browR = new THREE.Group();
  browR.position.set(0.07, 0.088, 0.175);
  browR.add(new THREE.Mesh(browGeo, browMat));
  head.add(browR);

  // Swappable Expressive 3D Mouths
  const mouthRoot = new THREE.Group();
  mouthRoot.position.set(0, -0.078, 0.176);
  head.add(mouthRoot);

  // Smile / Calm smile arc
  const smileArcGeo = new THREE.TorusGeometry(0.042, 0.011, 8, 16, Math.PI * 0.85);
  const mouthSmile = new THREE.Mesh(smileArcGeo, mouthMat);
  mouthSmile.rotation.z = Math.PI + (Math.PI - Math.PI * 0.85) / 2;
  mouthSmile.position.y = 0.015;
  mouthRoot.add(mouthSmile);

  // Frown arc
  const mouthFrown = new THREE.Mesh(smileArcGeo, mouthMat);
  mouthFrown.rotation.z = (Math.PI - Math.PI * 0.85) / 2;
  mouthFrown.position.y = -0.025;
  mouthRoot.add(mouthFrown);

  // Big open happy D-shape smile (flat upper lip + curved lower smile + white teeth strip)
  const happyShape = new THREE.Shape();
  happyShape.moveTo(-0.048, 0.012);
  happyShape.lineTo(0.048, 0.012);
  happyShape.absarc(0, 0.012, 0.048, 0, Math.PI, true);
  happyShape.closePath();
  const happyGeo = new THREE.ExtrudeGeometry(happyShape, { depth: 0.014, bevelEnabled: false });
  happyGeo.center();
  const mouthHappy = new THREE.Group();
  const happyBg = new THREE.Mesh(happyGeo, mouthMat);
  const happyTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.013, 0.016), whiteMat);
  happyTeeth.userData.noOutline = true;
  happyTeeth.position.set(0, 0.012, 0.002);
  mouthHappy.add(happyBg, happyTeeth);
  mouthRoot.add(mouthHappy);

  // Straining grimace / grit teeth bar
  const mouthStrain = new THREE.Group();
  const gritBg = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.034, 0.02), darkFeatureMat);
  const gritTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.02, 0.024), whiteMat);
  gritTeeth.userData.noOutline = true;
  mouthStrain.add(gritBg, gritTeeth);
  mouthRoot.add(mouthStrain);

  // Sigh / dizzy small 'O' mouth
  const mouthO = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.009, 8, 14), mouthMat);
  mouthRoot.add(mouthO);

  const mouths = {
    smile: mouthSmile,
    frown: mouthFrown,
    happy: mouthHappy,
    strain: mouthStrain,
    o: mouthO,
  };

  // Sculpted 3D Hair Cap (and Carl Rogers beard + round glasses!)
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  if (isRogers) {
    // Distinguished silver swept-back hair cap + side temples
    const backCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.196, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    backCap.rotation.x = -0.38;
    backCap.position.set(0, 0.02, -0.015);
    hairGroup.add(backCap);

    for (const side of [-1, 1]) {
      const sideTuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.085, 4, 8), hairMat);
      sideTuft.position.set(side * 0.168, 0.04, 0.02);
      sideTuft.rotation.z = side * 0.15;
      hairGroup.add(sideTuft);
    }

    // Neat sculpted beard & mustache
    const jawBeard = new THREE.Mesh(
      new THREE.SphereGeometry(0.193, 16, 12, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      hairMat
    );
    jawBeard.userData.noOutline = true;
    jawBeard.rotation.x = 0.18;
    jawBeard.scale.set(1.01, 1.04, 1.03);
    jawBeard.position.set(0, -0.016, 0.010);
    head.add(jawBeard);

    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.068, 4, 10), hairMat);
    mustache.userData.noOutline = true;
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, -0.046, 0.186);
    head.add(mustache);

    // Round vintage wire-frame glasses
    const glasses = new THREE.Group();
    glasses.position.set(0, 0.032, 0.188);
    const frameMat = toonMat(0xd4a64a, { map: cachedBrass });
    const lensMat = new THREE.MeshBasicMaterial({
      color: 0xdff2ff,
      transparent: true,
      opacity: 0.25,
    });

    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.007, 8, 20), frameMat);
      rim.position.x = side * 0.068;
      glasses.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.044, 16), lensMat);
      lens.userData.noOutline = true;
      lens.position.set(side * 0.068, 0, -0.002);
      glasses.add(lens);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.16), frameMat);
      arm.position.set(side * 0.118, 0.005, -0.078);
      glasses.add(arm);
    }
    const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.026, 4, 6), frameMat);
    bridge.rotation.z = Math.PI / 2;
    glasses.add(bridge);
    head.add(glasses);
  } else {
    // Youthful sculpted multi-part 3D hair cap + swept front bangs
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.202, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    cap.rotation.x = -0.22;
    cap.position.set(0, 0.038, -0.012);
    hairGroup.add(cap);

    const bangMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.15, 6, 12), hairMat);
    bangMain.rotation.z = Math.PI / 2 - 0.18;
    bangMain.rotation.y = 0.18;
    bangMain.position.set(0.02, 0.155, 0.128);
    hairGroup.add(bangMain);

    const bangSide = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.09, 6, 10), hairMat);
    bangSide.rotation.z = Math.PI / 2 + 0.35;
    bangSide.position.set(-0.095, 0.142, 0.11);
    hairGroup.add(bangSide);

    const crownTuft = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 8), hairMat);
    crownTuft.rotation.z = -0.45;
    crownTuft.rotation.x = -0.25;
    crownTuft.position.set(0.05, 0.245, -0.02);
    hairGroup.add(crownTuft);
  }

  // -------------------------------------------------------------------------
  // Articulated Arms (Rolled sleeves / tweed sleeves + forearms + shaped hands with thumbs)
  // -------------------------------------------------------------------------
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isRogers ? 0.235 : 0.215), 0.465, 0);
    spine.add(shoulder);

    if (isRogers) {
      // Full tweed upper sleeve + elbow + tweed lower sleeve + shirt cuff
      const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.17, 6, 12), shirtMat);
      upperSleeve.position.set(0, -0.10, 0);
      upperSleeve.castShadow = true;
      shoulder.add(upperSleeve);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.22, 0);
      shoulder.add(elbow);

      const lowerSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.17, 6, 12), shirtMat);
      lowerSleeve.position.set(0, -0.10, 0);
      lowerSleeve.castShadow = true;
      elbow.add(lowerSleeve);

      const shirtCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.053, 0.032, 12), collarMat);
      shirtCuff.position.set(0, -0.20, 0);
      elbow.add(shirtCuff);

      const wrist = buildHand(side, skinMat);
      wrist.position.set(0, -0.245, 0);
      elbow.add(wrist);
      return { shoulder, elbow, wrist };
    } else {
      // Short sleeve + rolled cuff ring + bare skin upper/forearm
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.14, 12), shirtMat);
      sleeve.position.set(0, -0.065, 0);
      sleeve.castShadow = true;
      shoulder.add(sleeve);

      const rolledCuff = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.017, 8, 16), collarMat);
      rolledCuff.rotation.x = Math.PI / 2;
      rolledCuff.position.set(0, -0.135, 0);
      shoulder.add(rolledCuff);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.11, 6, 10), skinMat);
      upperArm.position.set(0, -0.15, 0);
      upperArm.castShadow = true;
      shoulder.add(upperArm);

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.23, 0);
      shoulder.add(elbow);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.17, 6, 10), skinMat);
      forearm.position.set(0, -0.105, 0);
      forearm.castShadow = true;
      elbow.add(forearm);

      const wrist = buildHand(side, skinMat);
      wrist.position.set(0, -0.23, 0);
      elbow.add(wrist);
      return { shoulder, elbow, wrist };
    }
  }

  function buildHand(side, mat) {
    const wrist = new THREE.Group();

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.042), mat);
    palm.position.set(0, -0.025, 0);
    palm.castShadow = true;
    wrist.add(palm);

    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.036, 4, 8), mat);
    fingers.rotation.z = Math.PI / 2;
    fingers.position.set(0, -0.068, 0.004);
    wrist.add(fingers);

    // Distinct articulated thumb pivot (supports thumbs-up!)
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(side * -0.036, -0.018, 0.018);
    const thumbMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.032, 4, 8), mat);
    thumbMesh.position.set(0, -0.018, 0.01);
    thumbPivot.rotation.z = side * 0.45;
    thumbPivot.rotation.x = -0.35;
    thumbPivot.add(thumbMesh);
    wrist.add(thumbPivot);

    wrist.userData.thumbPivot = thumbPivot;
    return wrist;
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);

  // -------------------------------------------------------------------------
  // Articulated Legs (Cuffed jeans / slacks + two-tone sneakers with soles)
  // -------------------------------------------------------------------------
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.03, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 6, 12), pantsMat);
    thigh.position.set(0, -0.17, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.35, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.23, 6, 12), pantsMat);
    shin.position.set(0, -0.16, 0);
    shin.castShadow = true;
    knee.add(shin);

    // Rolled denim cuff (or neat trouser hem for Rogers)
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.069, 0.069, 0.052, 14), cuffMat);
    cuff.position.set(0, -0.295, 0);
    cuff.castShadow = true;
    knee.add(cuff);

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.35, 0);
    knee.add(ankle);

    // Two-tone sneaker (or oxford shoe) with thick sculpted sole & toe cap
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.042, 0.235), shoeSoleMat);
    sole.position.set(0, -0.048, 0.042);
    sole.castShadow = true;
    sole.receiveShadow = true;
    ankle.add(sole);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.11, 6, 12), shoeMainMat);
    upper.rotation.x = Math.PI / 2;
    upper.position.set(0, -0.008, 0.032);
    upper.castShadow = true;
    ankle.add(upper);

    if (!isRogers) {
      // White rubber sneaker toe cap
      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), shoeSoleMat);
      toeCap.scale.set(1.0, 0.72, 1.05);
      toeCap.position.set(0, -0.015, 0.105);
      ankle.add(toeCap);
    }

    return { hip, knee, ankle };
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // Add crisp black comic ink outlines to all character parts
  addOutline(root, 0.013);

  const rig = {
    variant,
    root,
    bodyScale,
    hips,
    spine,
    neckPivot,
    head,
    eyesGroup,
    browL,
    browR,
    mouths,
    armL,
    armR,
    legL,
    legR,
  };

  resetCharacterPose(rig);
  return rig;
}

/**
 * Deterministically resets every joint, expression, and squash-stretch value.
 */
export function resetCharacterPose(char) {
  char.root.position.set(0, 0, 0);
  char.root.rotation.set(0, 0, 0);
  char.root.scale.set(1, 1, 1);
  char.bodyScale.scale.set(1, 1, 1);

  char.hips.position.set(0, 0.80, 0);
  char.hips.rotation.set(0, 0, 0);

  char.spine.rotation.set(0, 0, 0);
  char.neckPivot.rotation.set(0, 0, 0);
  char.head.rotation.set(0, 0, 0);
  char.eyesGroup.scale.set(1, 1, 1);

  for (const arm of [char.armL, char.armR]) {
    const side = arm === char.armL ? -1 : 1;
    arm.shoulder.rotation.set(0, 0, side * -0.14);
    arm.elbow.rotation.set(-0.18, 0, 0);
    arm.wrist.rotation.set(0, 0, 0);
    arm.wrist.userData.thumbPivot.rotation.set(-0.35, 0, side * 0.45);
  }

  for (const leg of [char.legL, char.legR]) {
    leg.hip.rotation.set(0, 0, 0);
    leg.knee.rotation.set(0, 0, 0);
    leg.ankle.rotation.set(0, 0, 0);
  }

  setExpression(char, char.variant === 'rogers' ? 'warmSmile' : 'calmSmile', 0);
}

/**
 * Volume-preserving squash & stretch anchored at character's feet.
 */
export function applySquashStretch(char, scaleY = 1.0) {
  const inv = 1 / Math.sqrt(Math.max(0.4, scaleY));
  char.bodyScale.scale.set(inv, scaleY, inv);
}

/**
 * Subtle idle breathing chest & shoulder motion.
 */
export function applyBreathing(char, t, amount = 1.0) {
  const b = Math.sin(t * 2.4) * 0.018 * amount;
  char.spine.rotation.x += b * 0.6;
  char.hips.position.y += b * 0.4;
  char.armL.shoulder.rotation.z -= b * 0.8;
  char.armR.shoulder.rotation.z += b * 0.8;
}

/**
 * Swaps 3D mouth meshes & brow angles for clear comic storytelling.
 */
export function setExpression(char, preset = 'calmSmile', talkTime = null) {
  for (const k of Object.keys(char.mouths)) {
    char.mouths[k].visible = false;
  }

  char.browL.position.y = 0.088;
  char.browR.position.y = 0.088;
  char.browL.rotation.set(0, 0, 0);
  char.browR.rotation.set(0, 0, 0);

  if (preset === 'frown') {
    char.mouths.frown.visible = true;
    char.browL.rotation.z = -0.36;
    char.browR.rotation.z = 0.36;
    char.browL.position.y = 0.078;
    char.browR.position.y = 0.078;
  } else if (preset === 'dizzy') {
    char.mouths.o.visible = true;
    char.browL.rotation.z = 0.32;
    char.browR.rotation.z = 0.25;
    char.browL.position.y = 0.098;
    char.browR.position.y = 0.078;
  } else if (preset === 'strain') {
    char.mouths.strain.visible = true;
    char.browL.rotation.z = -0.45;
    char.browR.rotation.z = 0.45;
    char.browL.position.y = 0.075;
    char.browR.position.y = 0.075;
  } else if (preset === 'sigh') {
    char.mouths.o.visible = true;
    char.browL.rotation.z = 0.22;
    char.browR.rotation.z = -0.22;
    char.browL.position.y = 0.092;
    char.browR.position.y = 0.092;
  } else if (preset === 'happy') {
    char.mouths.happy.visible = true;
    char.browL.rotation.z = 0.14;
    char.browR.rotation.z = -0.14;
    char.browL.position.y = 0.102;
    char.browR.position.y = 0.102;
  } else if (preset === 'warmSmile') {
    char.mouths.smile.visible = true;
    char.browL.rotation.z = 0.12;
    char.browR.rotation.z = -0.12;
    char.browL.position.y = 0.096;
    char.browR.position.y = 0.096;
  } else {
    // calmSmile
    char.mouths.smile.visible = true;
    char.browL.rotation.z = 0.06;
    char.browR.rotation.z = -0.06;
  }

  // Optional rhythmic speech lip-sync toggle
  if (talkTime !== null && talkTime > 0) {
    const open = Math.sin(talkTime * 15.5) > 0.35;
    if (open) {
      for (const k of Object.keys(char.mouths)) char.mouths[k].visible = false;
      char.mouths.happy.visible = true;
      char.mouths.happy.scale.set(0.85, 0.80, 1.0);
    } else {
      char.mouths.happy.scale.set(1.0, 1.0, 1.0);
    }
  } else {
    char.mouths.happy.scale.set(1.0, 1.0, 1.0);
  }
}

/**
 * Procedural brisk walk cycle (phase in radians).
 */
export function poseWalk(char, phase, stride = 0.58) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  char.hips.position.y = 0.80 + Math.abs(c) * 0.042 - 0.015;
  char.hips.rotation.y = s * 0.09;
  char.spine.rotation.y = -s * 0.11;
  char.spine.rotation.x = 0.06;

  char.legL.hip.rotation.x = -s * stride;
  char.legR.hip.rotation.x = s * stride;
  char.legL.knee.rotation.x = Math.max(0, s) * stride * 0.95 + 0.08;
  char.legR.knee.rotation.x = Math.max(0, -s) * stride * 0.95 + 0.08;

  char.armL.shoulder.rotation.x = s * stride * 0.72;
  char.armR.shoulder.rotation.x = -s * stride * 0.72;
  char.armL.elbow.rotation.x = -0.35 - Math.max(0, -s) * 0.25;
  char.armR.elbow.rotation.x = -0.35 - Math.max(0, s) * 0.25;
}

/**
 * Procedural upbeat jog cycle for the Sunny Garden Path finale.
 */
export function poseJog(char, phase) {
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  const bounce = Math.abs(s);
  char.hips.position.y = 0.80 + bounce * 0.085 - 0.02;
  char.hips.rotation.y = s * 0.13;
  char.spine.rotation.x = 0.16;
  char.spine.rotation.y = -s * 0.16;
  char.head.rotation.x = -0.10;

  char.legL.hip.rotation.x = -s * 0.88;
  char.legR.hip.rotation.x = s * 0.88;
  char.legL.knee.rotation.x = (s > 0 ? s * 1.25 : 0.18 - c * 0.15);
  char.legR.knee.rotation.x = (-s > 0 ? -s * 1.25 : 0.18 + c * 0.15);

  char.armL.shoulder.rotation.x = s * 0.85;
  char.armR.shoulder.rotation.x = -s * 0.85;
  char.armL.shoulder.rotation.z = 0.16;
  char.armR.shoulder.rotation.z = -0.16;
  char.armL.elbow.rotation.x = -1.15;
  char.armR.elbow.rotation.x = -1.15;
}
